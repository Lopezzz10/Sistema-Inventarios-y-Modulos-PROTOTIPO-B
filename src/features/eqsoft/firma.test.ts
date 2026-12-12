import { describe, expect, it } from "vitest";
import { firmaPrices } from "./firma";
describe("precios de firma electrónica", () => {
  it("usa los precios con IVA indicados", () => {
    expect(Object.fromEntries(firmaPrices)).toEqual({
      "30 Días": "15", "6 Meses": "16", "1 Año": "17", "2 Años": "26.50",
      "3 Años": "35.50", "4 Años": "45.50", "5 Años": "51.50",
    });
  });
});
