import { artColours, type ProofResult, type ProofZoneId } from '../../lib/proof';
import type { Roles } from '../../lib/color';

type Dot = { cx: number; cy: number; r: number };

// One static screen of dots: an arch that thins from the inked crown to the foot.
const HALFTONE_DOTS: Dot[] = [];
for (let y = 52; y <= 286; y += 13) {
  for (let x = 45; x <= 275; x += 13) {
    const inCrown = (x - 160) ** 2 + (y - 160) ** 2 <= 103 ** 2 && y <= 160;
    const inBody = Math.abs(x - 160) <= 103 && y >= 160 && y <= 286;
    if (!inCrown && !inBody) continue;
    const tone = Math.max(0, Math.min(1, (286 - y) / (286 - 52)));
    HALFTONE_DOTS.push({ cx: x, cy: y, r: Number((0.65 + 4.35 * tone).toFixed(2)) });
  }
}

function zoneOf(result: ProofResult, id: ProofZoneId) {
  return result.zones.find((zone) => zone.id === id)!;
}

export default function WebsiteScene({
  result,
  roles,
  headline,
}: {
  result: ProofResult;
  roles: Roles;
  headline: string;
}) {
  const header = zoneOf(result, 'header');
  const hero = zoneOf(result, 'hero');
  const button = zoneOf(result, 'button');
  const visit = zoneOf(result, 'visit');
  const { accent, ink } = artColours(roles);

  return (
    <div
      className="relative overflow-hidden rounded-sm border-2 border-light-on-surface shadow-[5px_5px_0px_0px_#181C1E] dark:border-dark-outline dark:shadow-[5px_5px_0px_0px_#0B0F10]"
      style={{ backgroundColor: header.fill, color: header.ink }}
    >
      <header
        className="flex flex-wrap items-center justify-between gap-x-gutter-md gap-y-gutter-xs px-gutter-md py-gutter-sm sm:px-gutter-lg"
        style={{ backgroundColor: header.fill, color: header.ink }}
      >
        <span className="font-headline text-title-md font-bold tracking-[-0.03em]">Halftone Press</span>
        <span className="flex flex-wrap gap-x-gutter-md gap-y-gutter-xs font-label text-label-sm">
          <span>Work</span>
          <span>Services</span>
          <span>Visit</span>
        </span>
      </header>

      <div
        className="grid grid-cols-1 gap-gutter-lg px-gutter-md py-gutter-lg sm:px-gutter-lg sm:py-gutter-xl md:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] md:items-center"
        style={{ backgroundColor: hero.fill, color: hero.ink }}
      >
        <div className="flex min-w-0 flex-col items-start gap-gutter-md">
          <p className="flex items-center gap-gutter-sm font-label text-label-sm">
            <span aria-hidden="true" className="inline-block h-[3px] w-6 shrink-0" style={{ backgroundColor: hero.ink }} />
            Letterpress and risograph
          </p>
          <h4 className="min-w-0 max-w-full font-headline text-[clamp(2.1rem,6vw,3.75rem)] font-extrabold leading-[0.94] tracking-[-0.045em] [overflow-wrap:anywhere]">
            {headline}
          </h4>
          <p className="max-w-[36ch] font-body text-body-md leading-[1.55]">
            Books, posters and invitations printed by hand in small runs.
          </p>
          <div className="flex flex-wrap items-center gap-x-gutter-md gap-y-gutter-sm">
            <span
              className="inline-flex min-h-11 items-center rounded-sm px-gutter-md py-gutter-xs font-label text-label-lg"
              style={{ backgroundColor: button.fill, color: button.ink }}
            >
              Book a press run
            </span>
            <span className="font-label text-label-sm underline decoration-2 underline-offset-4">
              See recent work
            </span>
          </div>
        </div>

        <div
          className="relative min-h-56 overflow-hidden rounded-lg md:min-h-[19rem]"
          style={{ backgroundColor: roles.surface.hex }}
        >
          <svg
            aria-hidden="true"
            focusable="false"
            viewBox="0 0 320 320"
            preserveAspectRatio="xMidYMid slice"
            className="absolute inset-0 h-full w-full"
          >
            <g fill={accent}>
              {HALFTONE_DOTS.map((dot) => (
                <circle key={`${dot.cx}-${dot.cy}`} cx={dot.cx} cy={dot.cy} r={dot.r} />
              ))}
            </g>
            <g stroke={ink} fill="none">
              <path d="M24 29H82" strokeWidth="2" strokeLinecap="round" />
              <path d="M238 29H296" strokeWidth="1.25" strokeDasharray="2 6" strokeLinecap="round" />
              <circle cx="96" cy="29" r="2.5" fill={ink} stroke="none" />
              <path d="M24 292H62" strokeWidth="2" strokeLinecap="round" />
            </g>
            <g transform="translate(268 66)" stroke={ink} fill="none">
              <circle r="11" strokeWidth="1.5" />
              <path d="M0 -18V18M-18 0H18" strokeWidth="1.5" />
              <circle r="2.5" fill={ink} stroke="none" />
            </g>
            <rect x="74" y="288" width="34" height="8" rx="1" fill={accent} />
          </svg>
        </div>
      </div>

      <footer
        className="flex flex-wrap items-center gap-x-gutter-sm gap-y-gutter-xs px-gutter-md py-gutter-sm font-body text-body-sm sm:px-gutter-lg"
        style={{ backgroundColor: visit.fill, color: visit.ink }}
      >
        <span aria-hidden="true" className="inline-block h-1.5 w-1.5 shrink-0 rounded-full" style={{ backgroundColor: visit.ink }} />
        <span>Open Tuesday to Saturday, 12 Mill Lane</span>
      </footer>
    </div>
  );
}
