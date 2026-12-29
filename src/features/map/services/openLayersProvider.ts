import "ol/ol.css";
import Map from "ol/Map";
import View from "ol/View";
import TileLayer from "ol/layer/Tile";
import XYZ from "ol/source/XYZ";
import OSM from "ol/source/OSM";
import VectorLayer from "ol/layer/Vector";
import VectorSource from "ol/source/Vector";
import Feature from "ol/Feature";
import Point from "ol/geom/Point";
import { fromLonLat, toLonLat } from "ol/proj";
import { Style, Circle as CircleStyle, Fill, Stroke } from "ol/style";
import type { MapProvider, MapInitOptions, MarkerOptions, CameraOptions, LatLng, MapType, LocationSuggestion, ClickModifiers, MarkerVariant } from "../types/map.types";

/** Free satellite imagery (Esri World Imagery) — no API key required. */
const ESRI_SATELLITE =
  "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}";

/**
 * OpenLayers implementation of the provider interface.
 * Uses free OSM / Esri tiles, so it works with no API key. Isolated here like every provider.
 */
export class OpenLayersProvider implements MapProvider {
  readonly id = "openlayers";
  private map: Map | null = null;
  private base: TileLayer<any> | null = null;
  private markerSource = new VectorSource();

  private sourceFor(type: MapType) {
    return type === "roadmap" ? new OSM() : new XYZ({ url: ESRI_SATELLITE, attributions: "Esri, Maxar, Earthstar Geographics" });
  }

  async initializeMap(options: MapInitOptions): Promise<void> {
    this.base = new TileLayer({ source: this.sourceFor(options.mapType) });
    const markerLayer = new VectorLayer({ source: this.markerSource });
    this.map = new Map({
      target: options.container,
      layers: [this.base, markerLayer],
      view: new View({ center: fromLonLat([options.center.lng, options.center.lat]), zoom: options.zoom }),
    });
  }

  /**
   * Marker styling per variant. "pending" is the dropped pin for a catch about to be
   * logged (deliberately the loudest thing on the map); "live" is the user's own moving
   * position, drawn as a halo so it reads as "you" rather than as data.
   */
  private styleFor(variant: MarkerVariant = "default"): Style {
    if (variant === "pending") {
      return new Style({
        image: new CircleStyle({
          radius: 11,
          fill: new Fill({ color: "#fbbf24" }),
          stroke: new Stroke({ color: "#fff", width: 3 }),
        }),
      });
    }
    if (variant === "live") {
      return new Style({
        image: new CircleStyle({
          radius: 8,
          fill: new Fill({ color: "#1a73e8" }),
          stroke: new Stroke({ color: "#fff", width: 3 }),
        }),
      });
    }
    return new Style({
      image: new CircleStyle({ radius: 7, fill: new Fill({ color: "#2dd4bf" }), stroke: new Stroke({ color: "#fff", width: 2 }) }),
    });
  }

  addMarker(marker: MarkerOptions): void {
    // Re-adding the same id (e.g. a live position update) should move the marker, not
    // throw or silently stack a second feature on top of the first.
    this.removeMarker(marker.id);
    const f = new Feature({ geometry: new Point(fromLonLat([marker.position.lng, marker.position.lat])) });
    f.setId(marker.id);
    f.set("layerId", marker.layerId);
    f.setStyle(this.styleFor(marker.variant));
    this.markerSource.addFeature(f);
  }
  removeMarker(id: string): void {
    const f = this.markerSource.getFeatureById(id);
    if (f) this.markerSource.removeFeature(f);
  }
  clearLayer(layerId: string): void {
    this.markerSource.getFeatures().filter((f) => f.get("layerId") === layerId).forEach((f) => this.markerSource.removeFeature(f));
  }
  moveCamera(options: CameraOptions): void {
    const view = this.map?.getView();
    if (!view) return;
    const center = fromLonLat([options.center.lng, options.center.lat]);
    if (options.animate) view.animate({ center, zoom: options.zoom ?? view.getZoom() });
    else { view.setCenter(center); if (options.zoom != null) view.setZoom(options.zoom); }
  }
  zoomBy(delta: number): void {
    const view = this.map?.getView();
    if (!view) return;
    const current = view.getZoom() ?? 12;
    view.animate({ zoom: current + delta, duration: 200 });
  }
  getCamera(): CameraOptions | null {
    const view = this.map?.getView();
    if (!view) return null;
    const center = view.getCenter();
    if (!center) return null;
    const [lng, lat] = toLonLat(center);
    return { center: { lat, lng }, zoom: view.getZoom() };
  }
  onCameraChange(listener: (camera: CameraOptions) => void): () => void {
    if (!this.map) return () => {};
    const handler = () => {
      const cam = this.getCamera();
      if (cam) listener(cam);
    };
    this.map.on("moveend", handler);
    return () => this.map?.un("moveend", handler);
  }
  onMapClick(listener: (position: LatLng, modifiers: ClickModifiers) => void): () => void {
    if (!this.map) return () => {};
    const handler = (e: any) => {
      const [lng, lat] = toLonLat(e.coordinate);
      const src: MouseEvent | undefined = e.originalEvent;
      listener(
        { lat, lng },
        {
          shift: !!src?.shiftKey,
          alt: !!src?.altKey,
          ctrl: !!src?.ctrlKey,
          meta: !!src?.metaKey,
        },
      );
    };
    this.map.on("click", handler);

    // Long-press: hold still for LONG_PRESS_MS. Any real movement means the user is
    // panning, so the timer is cancelled. Android also fires `contextmenu` on a long press
    // (and desktop on right-click); that path is deduplicated against the timer.
    const LONG_PRESS_MS = 550;
    const MOVE_TOLERANCE_PX = 10;
    const map = this.map;
    const el = map.getViewport();
    let timer: number | undefined;
    let start: { x: number; y: number } | null = null;
    let lastFired = 0;
    const fireAt = (ev: MouseEvent | PointerEvent) => {
      lastFired = Date.now();
      const [lng, lat] = toLonLat(map.getEventCoordinate(ev));
      listener({ lat, lng }, { shift: false, alt: false, ctrl: false, meta: false, longPress: true });
    };
    const cancel = () => { window.clearTimeout(timer); timer = undefined; start = null; };
    const onDown = (ev: PointerEvent) => {
      if (ev.pointerType === "mouse" || !ev.isPrimary) return;
      start = { x: ev.clientX, y: ev.clientY };
      timer = window.setTimeout(() => { fireAt(ev); cancel(); }, LONG_PRESS_MS);
    };
    const onMove = (ev: PointerEvent) => {
      if (start && Math.hypot(ev.clientX - start.x, ev.clientY - start.y) > MOVE_TOLERANCE_PX) cancel();
    };
    const onContext = (ev: MouseEvent) => {
      ev.preventDefault();
      if (Date.now() - lastFired > 800) fireAt(ev);
    };
    el.addEventListener("pointerdown", onDown);
    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerup", cancel);
    el.addEventListener("pointercancel", cancel);
    el.addEventListener("contextmenu", onContext);

    return () => {
      cancel();
      this.map?.un("click", handler);
      el.removeEventListener("pointerdown", onDown);
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerup", cancel);
      el.removeEventListener("pointercancel", cancel);
      el.removeEventListener("contextmenu", onContext);
    };
  }
  setMapType(type: MapType): void { this.base?.setSource(this.sourceFor(type)); }
  getCurrentLocation(): Promise<LatLng> {
    return new Promise((resolve, reject) =>
      navigator.geolocation.getCurrentPosition(
        (p) => resolve({ lat: p.coords.latitude, lng: p.coords.longitude }),
        (e) => reject(e),
      ),
    );
  }
  async searchLocation(query: string): Promise<LatLng | null> {
    const results = await this.geocode(query, 1);
    return results[0] ?? null;
  }
  async searchSuggestions(query: string): Promise<LocationSuggestion[]> {
    if (!query.trim()) return [];
    const res = await fetch(
      `https://nominatim.openstreetmap.org/search?format=json&limit=5&q=${encodeURIComponent(query)}`,
    );
    const data = (await res.json()) as Array<{ place_id: number; display_name: string; lat: string; lon: string }>;
    return data.map((d) => ({
      id: String(d.place_id),
      label: d.display_name,
      position: { lat: parseFloat(d.lat), lng: parseFloat(d.lon) },
    }));
  }
  /** Free OpenStreetMap Nominatim geocoder, shared by searchLocation. */
  private async geocode(query: string, limit: number): Promise<LatLng[]> {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/search?format=json&limit=${limit}&q=${encodeURIComponent(query)}`,
    );
    const data = (await res.json()) as Array<{ lat: string; lon: string }>;
    return data.map((d) => ({ lat: parseFloat(d.lat), lng: parseFloat(d.lon) }));
  }
  destroy(): void { this.map?.setTarget(undefined); this.map = null; }
}
