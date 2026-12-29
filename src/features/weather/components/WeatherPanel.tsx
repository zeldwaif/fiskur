import { Panel, SectionHeader, DataRow } from "@/components/ui";
import { LoadingState, ErrorState } from "@/components/feedback";
import { useWeather } from "../hooks/useWeather";
import { usePreferences } from "@/store/preferences";
import { formatTemperature, formatWind } from "@/utils/units";
import { OfflineNote } from "@/components/feedback/OfflineNote";

export function WeatherPanel({ lat, lng }: { lat: number; lng: number }) {
  const { data, status } = useWeather(lat, lng);
  const { units } = usePreferences();
  if (status === "loading") return <Panel><LoadingState /></Panel>;
  if (status === "error" || !data) {
    return <Panel><ErrorState message="Weather unavailable — check your connection and try again." /></Panel>;
  }
  return (
    <Panel>
      <SectionHeader title="Weather" />
      <DataRow label="Conditions" value={data.conditionLabel} />
      <DataRow label="Air temperature" value={formatTemperature(data.temperatureF, units)} />
      <DataRow label="Wind" value={`${formatWind(data.windMph, units)} ${data.windDirection}`} />
      {data.cachedAt && <OfflineNote cachedAt={data.cachedAt} />}
    </Panel>
  );
}
