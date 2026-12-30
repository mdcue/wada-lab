import { artColours, type ProofResult } from '../../lib/proof';
import { contrast, type Roles } from '../../lib/color';
import { InkStrip, RegistrationMark, sameHex, zoneOf, type PaletteInk } from './ProofParts';

export default function WebsiteScene({
  result,
  roles,
  headline,
  colors,
}: {
  result: ProofResult;
  roles: Roles;
  headline: string;
  colors: readonly PaletteInk[];
}) {
  const header = zoneOf(result, 'header');
  const hero = zoneOf(result, 'hero');
  const button = zoneOf(result, 'button');
  const visit = zoneOf(result, 'visit');
  const { accent, ink } = artColours(roles);
  const buttonNeedsOutline = contrast(button.fill, roles.background.hex) < 3;
  const panelOnBackground = sameHex(roles.surface.hex, roles.background.hex);
  const sharedArt = sameHex(accent, ink);
  const artOutline = roles.surface.hex;

  return (
    <div
      data-proof="website"
      className="relative min-w-0 overflow-hidden rounded-sm border-2 border-light-on-surface shadow-[5px_5px_0px_0px_#181C1E] dark:border-dark-outline dark:shadow-[5px_5px_0px_0px_#0B0F10]"
      style={{ backgroundColor: header.fill, color: header.ink }}
    >
      <header
        className="flex flex-wrap items-center justify-between gap-x-gutter-md gap-y-gutter-xs px-gutter-md py-1 sm:px-gutter-lg"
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
        className="grid grid-cols-1 gap-gutter-md px-gutter-md py-gutter-sm sm:px-gutter-lg sm:py-gutter-sm md:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] md:items-center"
        style={{ backgroundColor: hero.fill, color: hero.ink }}
      >
        <div className="flex min-w-0 flex-col items-start gap-gutter-sm">
          <p className="flex items-center gap-gutter-sm font-label text-label-sm">
            <span aria-hidden="true" className="inline-block h-[3px] w-6 shrink-0" style={{ backgroundColor: hero.ink }} />
            Letterpress and risograph
          </p>
          <h4 dir="auto" className="min-w-0 max-w-full font-headline text-[clamp(1.8rem,3.8vw,2.5rem)] font-extrabold leading-[0.94] tracking-[-0.045em] [overflow-wrap:anywhere]">
            {headline}
          </h4>
          <p className="max-w-[36ch] font-body text-body-sm leading-[1.45]">
            Books, posters and invitations printed by hand in small runs.
          </p>
          <div className="flex flex-wrap items-center gap-x-gutter-md gap-y-gutter-sm">
            <span
              data-primary-action=""
              className="inline-flex min-h-10 items-center rounded-sm border-2 px-gutter-md py-gutter-xs font-label text-label-lg"
              style={{
                backgroundColor: button.fill,
                color: button.ink,
                borderColor: buttonNeedsOutline ? button.ink : 'transparent',
              }}
            >
              Book a press run
            </span>
            <span className="font-label text-label-sm underline decoration-2 underline-offset-4">
              See recent work
            </span>
          </div>
        </div>

        <div
          data-art-panel=""
          className="relative min-h-[10.5rem] min-w-0 self-stretch overflow-hidden rounded-lg border-2"
          style={{
            backgroundColor: roles.surface.hex,
            borderColor: panelOnBackground ? ink : 'transparent',
            boxShadow: panelOnBackground ? `4px 4px 0px 0px ${ink}` : undefined,
          }}
        >
          <svg
            aria-hidden="true"
            focusable="false"
            viewBox="0 0 320 320"
            preserveAspectRatio="xMidYMid slice"
            className="absolute inset-0 h-full w-full"
          >
            <g data-art-shapes="" data-art-outlined={sharedArt ? '' : undefined}>
              <circle
                cx="198"
                cy="138"
                r="92"
                fill={accent}
                stroke={sharedArt ? artOutline : undefined}
                strokeWidth={sharedArt ? 5 : undefined}
              />
              <rect
                x="34"
                y="132"
                width="146"
                height="86"
                rx="43"
                transform="rotate(-18 107 175)"
                fill={ink}
                stroke={sharedArt ? artOutline : undefined}
                strokeWidth={sharedArt ? 5 : undefined}
              />
              <circle
                cx="246"
                cy="222"
                r="44"
                fill={accent}
                stroke={sharedArt ? artOutline : undefined}
                strokeWidth={sharedArt ? 5 : undefined}
              />
              <rect
                x="82"
                y="228"
                width="166"
                height="20"
                rx="10"
                transform="rotate(-8 165 238)"
                fill={ink}
                stroke={sharedArt ? artOutline : undefined}
                strokeWidth={sharedArt ? 5 : undefined}
              />
              <circle
                cx="198"
                cy="138"
                r="62"
                fill="none"
                stroke={sharedArt ? artOutline : ink}
                strokeWidth="7"
                strokeDasharray="4 9"
              />
              <path d="M36 96H92M228 286H284" stroke={accent} strokeWidth="6" strokeLinecap="round" />
            </g>
          </svg>
          <RegistrationMark className="left-2 top-2" ink={ink} />
          <RegistrationMark className="bottom-2 right-2" ink={ink} />
        </div>
      </div>

      <footer
        className="flex flex-wrap items-center gap-x-gutter-sm gap-y-gutter-xs px-gutter-md py-1 font-body text-body-sm sm:px-gutter-lg"
        style={{ backgroundColor: visit.fill, color: visit.ink }}
      >
        <span aria-hidden="true" className="inline-block h-1.5 w-1.5 shrink-0 rounded-full" style={{ backgroundColor: visit.ink }} />
        <span>Open Tuesday to Saturday, 12 Mill Lane</span>
      </footer>

      <InkStrip fill={visit.fill} ink={visit.ink} colors={colors} />
    </div>
  );
}
