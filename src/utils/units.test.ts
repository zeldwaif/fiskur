import { describe, it, expect } from "vitest";
import { formatLength, formatWeight, formatTemperature, formatWind, lengthToCm, weightToKg } from "./units";

describe("units", () => {
  it("formats canonical metric values in either system", () => {
    expect(formatLength(45.72, "metric")).toBe("45.7 cm");
    expect(formatLength(45.72, "imperial")).toBe("18 in");
    expect(formatWeight(2.5, "imperial")).toBe("5.5 lb");
    expect(formatTemperature(32, "metric")).toBe("0°C");
    expect(formatWind(10, "metric")).toBe("16 km/h");
  });

  it("converts imperial entry back to canonical cm/kg", () => {
    expect(lengthToCm(18, "imperial")).toBeCloseTo(45.7, 1);
    expect(weightToKg(5.5, "imperial")).toBeCloseTo(2.49, 2);
    expect(lengthToCm(40, "metric")).toBe(40);
  });
});
