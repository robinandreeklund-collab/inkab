# Renderingsstudion

Produktbilder på alla maskiner i biblioteket, i exakt samma miljö: samma
hålkälsbakgrund, samma trepunktsljus, samma kameravinkel och brännvidd, samma
lack och samma färghantering. Det enda som skiljer bilderna åt är maskinen.

```bash
scripts/render-studio/rendera.sh
```

Bilderna hamnar i `out/render-studio/bilder/<id>.png`, och om Pillow finns
läggs alla på ett ark i `out/render-studio/kontaktark.png`.

## Så går det till

1. **`prepare.mjs`** läser `data/library.json`, packar upp varje GLB (Blender
   läser inte meshopt-komprimeringen) och lägger på samma riktning som appen ger
   modellen (`upAxis`, `yawDeg`, `flipped`). Varianter med egen modell blir
   egna bilder, `<maskin>--<variant>.png`.
2. **`studio.py`** körs i Blender. För varje modell byggs scenen om från noll,
   så inget läcker mellan bilderna:
   - Exportens normaler slängs och räknas om. Annars blir maskinen kolsvart i
     Cycles.
   - Konverterarens grå standardmaterial (`maskin`) får INKAB-lacken `#3d566e`,
     samma färg som i appens 3D-vy. Material som konstruktören namngett själv
     lämnas orörda.
   - Maskinen centreras och ställs på golvet. Kameran står 35° från
     inmatningssidan och 22° upp, 70 mm. Avståndet räknas fram ur maskinens
     hörn så att den fyller bilden lika mycket varje gång.
   - Ljuset skalas med maskinens storlek, så att en pulpet och en 12 m
     rullbana blir lika belysta.
3. **`kontaktark.py`** lägger bilderna i ett rutnät med namn.

## Flaggor

| Flagga | Vad den gör |
| --- | --- |
| `--samples 128` | Cycles-samplingar. Fler blir renare men långsammare. |
| `--size 1600x1200` | Bildstorlek. |
| `--only a,b` | Bara vissa id:n (se `manifest.json`). |
| `--scale-true` | Samma kameraavstånd för alla, efter den största maskinen. Då går storlekarna att jämföra. |
| `--transparent` | Genomskinlig bakgrund. |
| `--paint 3d566e` | Annan lackfärg. |
| `--keep-materials` | Behåll modellernas egna färger. |

`BLENDER=/sökväg/till/blender` väljer en annan Blender, `RENDER_OUT` en annan
utkatalog.

## Blender

Skriptet fungerar med Blender 4.0 och senare. Blender från blender.org har
OpenImageDenoise, och då avbrusas bilderna. Ubuntus paket saknar det, och då
renderas bilderna utan avbrusning. Höj i så fall `--samples` till 256 eller
mer för rena bilder. glTF-importen kräver numpy (`apt install python3-numpy`
på Ubuntu).

Inställningarna som utgör studion står överst i `studio.py`: kameravinkel,
brännvidd, utfyllnad, bakgrundsfärg, exponering och lack.
