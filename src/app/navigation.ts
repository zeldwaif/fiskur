import type { FeatureKey } from "./featureFlags";
import type { IconName } from "@/components/ui/Icon";

export interface NavItem {
  id: string;
  label: string;
  /** Shorter label for the mobile bottom bar, where space is tight. */
  shortLabel?: string;
  icon: IconName;
  route: string;
  /** Gates visibility on a feature flag. */
  feature?: FeatureKey;
  /** Shown but marked as a placeholder / coming soon. */
  placeholder?: boolean;
  /**
   * Include in the mobile bottom bar, which only has room for about five items.
   * Marking these explicitly beats slicing the first five and silently dropping whatever
   * happens to sort last.
   */
  mobilePrimary?: boolean;
}

/** Ordered navigation. Desktop Sidebar and MobileNavigation both render from this. */
export const navigationItems: NavItem[] = [
  { id: "map", label: "Map", icon: "map", route: "/map", feature: "map", mobilePrimary: true },
  { id: "locations", label: "Locations", icon: "pin", route: "/locations", feature: "savedLocations" },
  { id: "logs", label: "Fishing Logs", shortLabel: "Logs", icon: "logbook", route: "/logs", feature: "fishingLogs", mobilePrimary: true },
  { id: "species", label: "Species", icon: "species", route: "/species", feature: "speciesData" },
  { id: "conditions", label: "Conditions", icon: "cloud", route: "/conditions", feature: "waterConditions", mobilePrimary: true },
  { id: "commercial", label: "Commercial", icon: "fish", route: "/commercial", feature: "commercialMarketplace", placeholder: true },
  { id: "leaderboard", label: "Leaderboard", shortLabel: "Ranks", icon: "trophy", route: "/leaderboard", feature: "socialFeatures", mobilePrimary: true },
  { id: "profile", label: "Profile", icon: "user", route: "/profile", feature: "profile", mobilePrimary: true },
  { id: "settings", label: "Settings", icon: "settings", route: "/settings", feature: "settings" },
];
