# 0004. Colour maths is written by hand and tested against published values

**Status:** accepted

**Context.** Contrast and colour distance are small, well-defined formulas. A dependency would add weight and hide the logic that makes this tool trustworthy.

**Decision.** Write WCAG contrast, sRGB to Lab (D50), CIEDE2000 and colour-vision simulation by hand. Test each against published reference values (for example the CIEDE2000 pairs from Sharma, Wu and Dalal). Compare displayed colours with displayed colours, so what you see is what is matched. Decide a tier on the unrounded ratio, and display it truncated.

**Consequences.** No colour library in the bundle. A wrong formula fails a test instead of shipping.
