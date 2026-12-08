import type { Product, ProductValueKey } from "./types";

/** Paketet en ny konfiguration startar med, innan kunden angett sitt eget. */
export const DEFAULT_PRODUCT: Product = {
  packageLengthMm: 5400,
  packageWidthMinMm: 800,
  packageWidthMaxMm: 1150,
  packageHeightMm: 1100,
  packageWeightKg: 1800,
  targetPackagesPerHour: 18,
};

/**
 * Om kunden har angett paket och kapacitet: bekräftat steget, eller ändrat
 * något från utgångsvärdena.
 *
 * Innan dess är 18 paket i timmen bara ett förval, och att varna för att en
 * paketlyft inte når det — vilket hände så fort man drog in en — var att
 * anmärka på en siffra kunden aldrig skrivit in.
 */
export function productGiven(product: Product): boolean {
  if (product.confirmed) return true;
  return (Object.keys(DEFAULT_PRODUCT) as (ProductValueKey)[]).some(
    (k) => product[k] !== DEFAULT_PRODUCT[k],
  );
}
