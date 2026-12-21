import { contrast, ratioText, tier, type WadaColor } from '../lib/color';
import { tierClass, tierLabel } from './tier';

export default function ContrastMatrix({ colors }: { colors: WadaColor[] }) {
  const pairs = colors.flatMap((a, i) =>
    colors.slice(i + 1).map((b) => ({ a, b, ratio: contrast(a.hex, b.hex) })),
  );
  const cell = 'py-gutter-sm pr-gutter-sm text-left border-b border-light-outline-variant dark:border-dark-outline-variant align-middle';

  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse font-body text-body-sm text-light-on-surface dark:text-dark-on-surface">
        <caption className="text-left font-headline text-headline-md mb-gutter-sm">WCAG contrast for every pair in this combination</caption>
        <thead>
          <tr className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            <th scope="col" className={cell}>Pair</th>
            <th scope="col" className={cell}>Ratio</th>
            <th scope="col" className={cell}>Rating</th>
          </tr>
        </thead>
        <tbody>
          {pairs.map(({ a, b, ratio }, index) => (
            <tr key={index}>
              <th scope="row" className={`${cell} font-body font-medium`}>{a.name} / {b.name}</th>
              <td className={`${cell} font-mono text-mono-sm whitespace-nowrap`}>{ratioText(ratio)} : 1</td>
              <td className={cell}>
                <span className={`inline-block font-label text-label-sm px-gutter-sm py-0.5 rounded-full border whitespace-nowrap ${tierClass(tier(ratio))}`}>
                  {tierLabel(tier(ratio))}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
