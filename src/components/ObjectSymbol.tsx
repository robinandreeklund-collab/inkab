import type { DrawnObject } from "@/lib/types";

/**
 * Symbolen för en truck eller en person, uppifrån, i objektets ruta.
 *
 * Ritas i en enhetsruta och skalas till objektets mått; en truck vrids så
 * att gafflarna pekar längs den längre sidan. Bara fyllningar, så att
 * skalningen inte gör linjerna olika tjocka.
 */
export function ObjectSymbol({
  object,
  kind,
  color,
}: {
  object: DrawnObject;
  kind: "truck" | "person";
  color: string;
}) {
  const alongX = object.l >= object.w;
  const transform = alongX
    ? `translate(${object.x} ${object.y}) scale(${object.l} ${object.w})`
    : `translate(${object.x + object.l} ${object.y}) rotate(90) scale(${object.w} ${object.l})`;
  return (
    <g transform={transform} pointerEvents="none">
      {kind === "truck" ? (
        <>
          {/* Karossen med motvikt, förarplatsen, masten och två gafflar. */}
          <rect x={0.02} y={0.08} width={0.58} height={0.84} rx={0.06} fill={color} fillOpacity={0.85} />
          <rect x={0.02} y={0.08} width={0.12} height={0.84} fill={color} />
          <ellipse cx={0.36} cy={0.5} rx={0.1} ry={0.2} fill="#ffffff" fillOpacity={0.9} />
          <rect x={0.6} y={0.12} width={0.05} height={0.76} fill={color} />
          <rect x={0.65} y={0.22} width={0.34} height={0.1} fill={color} />
          <rect x={0.65} y={0.68} width={0.34} height={0.1} fill={color} />
        </>
      ) : (
        <>
          {/* Axlar och huvud. */}
          <ellipse cx={0.5} cy={0.5} rx={0.46} ry={0.26} fill={color} fillOpacity={0.85} />
          <circle cx={0.5} cy={0.5} r={0.2} fill="#ffffff" />
          <circle cx={0.5} cy={0.5} r={0.15} fill={color} />
        </>
      )}
    </g>
  );
}
