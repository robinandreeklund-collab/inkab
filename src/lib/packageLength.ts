import type { Machine, Product } from "./types";

/**
 * Maskinlängd ur paketlängd.
 *
 * Testarna frågade om paketets storlek kan avgöra maskinens längd. För en
 * del maskiner kan den det: en rullbana bär paketet på längden och måste
 * vara minst ett paket lång, och en buffertbana är ett antal paket lång.
 * För andra inte — en kedjetransportör för paketet på tvären, och en
 * staplare har sitt mått oavsett paketet. Därför är det admin som säger
 * vilka maskiner det gäller och med vilken formel, per maskin:
 *
 *   längd ≥ antal paket × paketlängd + tillägg
 *
 * Regeln tillämpas på tre ställen: när maskinen dras in väljs det kortaste
 * utförandet som rymmer paketet (eller längden sätts, för en maskin med
 * steglös längd), inspektorn erbjuder att anpassa längden, och R-305 varnar
 * när maskinen är för kort för paketet.
 */

export type LengthFromPackage = { packages: number; extraMm: number };

/** Längden maskinen behöver för paketet, mm, eller null om regeln inte gäller. */
export function requiredLengthMm(
  machine: Pick<Machine, "lengthFromPackage">,
  product: Pick<Product, "packageLengthMm">,
): number | null {
  const rule = machine.lengthFromPackage;
  if (!rule || rule.packages <= 0) return null;
  return Math.round(rule.packages * product.packageLengthMm + rule.extraMm);
}

/**
 * Hur maskinen ska ställas in för paketet: det kortaste utförande som rymmer
 * det, eller en steglös längd. Null när maskinen inte följer paketet eller
 * inget går att ändra.
 */
export function fitToPackage(
  machine: Machine,
  product: Pick<Product, "packageLengthMm">,
): { variantId?: string; lengthMm?: number } | null {
  const need = requiredLengthMm(machine, product);
  if (need === null) return null;

  /*
   * Steglös längd först: en rullbana byggs i sektioner och kan få exakt den
   * längd paketet kräver. Annars det kortaste utförande som räcker.
   */
  const range = machine.parametricLength;
  if (range)
    return { lengthMm: Math.min(range.maxMm, Math.max(range.minMm, need)) };

  const variants = machine.variants ?? [];
  if (variants.length > 0) {
    const sorted = [...variants].sort(
      (a, b) => a.footprint.lengthMm - b.footprint.lengthMm,
    );
    // Det kortaste som räcker; räcker inget, det längsta som finns.
    const fits = sorted.find((v) => v.footprint.lengthMm >= need);
    return { variantId: (fits ?? sorted[sorted.length - 1]).id };
  }
  return null;
}
