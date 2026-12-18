import { contrast, ratioText, tier, type WadaColor } from '../lib/color';

const label = (t: string) => (t === 'AAA' ? 'AAA' : t === 'AA' ? 'AA' : t === 'large' ? 'Large' : 'None');

export default function ContrastMatrix({ colors }: { colors: WadaColor[] }) {
  const pairs = colors.flatMap((a, i) =>
    colors.slice(i + 1).map((b) => ({ a, b, ratio: contrast(a.hex, b.hex) })),
  );

  return (
    <table className="matrix">
      <caption>WCAG contrast for every pair in this combination</caption>
      <thead>
        <tr>
          <th scope="col">Pair</th>
          <th scope="col">Ratio</th>
          <th scope="col">Rating</th>
        </tr>
      </thead>
      <tbody>
        {pairs.map(({ a, b, ratio }) => (
          <tr key={`${a.name}-${b.name}`}>
            <th scope="row">{a.name} / {b.name}</th>
            <td className="ratio">{ratioText(ratio)} : 1</td>
            <td><span className={`badge tier-${tier(ratio)}`}>{label(tier(ratio))}</span></td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
