import type { Units } from "@/store/preferences";

/**
 * Unit conversion lives in one place. Data is stored canonically (cm, kg, °F and mph
 * from the weather API); everything here is display-side, so switching units never
 * rewrites a single stored catch.
 */
const CM_PER_IN = 2.54;
const KG_PER_LB = 0.45359237;
const KMH_PER_MPH = 1.609344;

const round1 = (n: number) => Math.round(n * 10) / 10;

export function formatLength(cm: number, units: Units): string {
  return units === "imperial" ? `${round1(cm / CM_PER_IN)} in` : `${round1(cm)} cm`;
}

export function formatWeight(kg: number, units: Units): string {
  return units === "imperial" ? `${round1(kg / KG_PER_LB)} lb` : `${round1(kg)} kg`;
}

export function formatTemperature(fahrenheit: number, units: Units): string {
  return units === "imperial" ? `${Math.round(fahrenheit)}°F` : `${Math.round(((fahrenheit - 32) * 5) / 9)}°C`;
}

export function formatWind(mph: number, units: Units): string {
  return units === "imperial" ? `${Math.round(mph)} mph` : `${Math.round(mph * KMH_PER_MPH)} km/h`;
}

export const lengthUnitLabel = (units: Units) => (units === "imperial" ? "in" : "cm");
export const weightUnitLabel = (units: Units) => (units === "imperial" ? "lb" : "kg");

/** Converts what the user typed in their display unit back to canonical cm / kg. */
export function lengthToCm(value: number, units: Units): number {
  return units === "imperial" ? round1(value * CM_PER_IN) : value;
}
export function weightToKg(value: number, units: Units): number {
  return units === "imperial" ? Math.round(value * KG_PER_LB * 100) / 100 : value;
}
