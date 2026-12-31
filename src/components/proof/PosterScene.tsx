import { artColours, PROOF_HEADLINES, type ProofResult } from '../../lib/proof';
import type { Roles } from '../../lib/color';
import { InkStrip, RegistrationMark, zoneOf, type PaletteInk } from './ProofParts';

export default function PosterScene({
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
  const dates = zoneOf(result, 'dates');
  const head = zoneOf(result, 'headline');
  const info = zoneOf(result, 'info');
  const stamp = zoneOf(result, 'stamp');
  const { accent, ink } = artColours(roles);
  const field = roles.background.hex;
  const panel = roles.surface.hex;
  const distinct = new Set(
    (['background', 'surface', 'text', 'accent'] as const).map((name) => roles[name].hex.toLowerCase()),
  ).size;
  const variant = distinct >= 4 ? 'four' : distinct === 3 ? 'three' : 'two';

  return (
    <div
      data-proof="poster"
      className="relative mx-auto w-full min-w-0 max-w-[17.5rem] overflow-hidden rounded-sm border-2 border-light-on-surface shadow-[5px_5px_0px_0px_#181C1E] dark:border-dark-outline dark:shadow-[5px_5px_0px_0px_#0B0F10] lg:max-w-[24rem]"
      style={{ backgroundColor: dates.fill, color: dates.ink }}
    >
      <div className="flex min-w-0 flex-col px-3.5 pt-2 pb-1.5 lg:px-5 lg:pt-2 lg:pb-1">
        <div
          data-zone="dates"
          className="flex min-w-0 items-start justify-between gap-3 lg:gap-4"
          style={{ backgroundColor: dates.fill, color: dates.ink }}
        >
          <div className="min-w-0">
            <p className="font-headline text-[0.92rem] font-bold leading-[1.15] tracking-[-0.02em] [overflow-wrap:anywhere] lg:text-[1.26rem]">
              14 to 16 Nov 2026
            </p>
            <p className="mt-0.5 font-body text-label-sm [overflow-wrap:anywhere] lg:mt-0.5 lg:text-title-md">
              Old Market Hall, 20 River Street
            </p>
          </div>
          <span className="shrink-0 pt-0.5 font-label text-label-sm font-medium leading-none lg:pt-1 lg:text-label-lg">Halftone Press</span>
        </div>

        <div data-poster-art="" data-art-variant={variant} className="relative mx-auto mt-0.5 w-full max-w-[12rem] lg:mt-0.5 lg:max-w-[14.5rem]">
          <div className="relative">
            <svg aria-hidden="true" focusable="false" viewBox="0 0 320 190" className="block h-auto w-full">
              {variant === 'two' && (
                <g data-art-shapes="" data-art-variant="two">
                  <path d="M78 176V100A82 82 0 0 1 242 100V176Z" fill={ink} />
                  <g stroke={field} strokeWidth="10">
                    <path d="M160 176V34M160 176L82 96M160 176L238 96M160 176L58 148M160 176L262 148" />
                  </g>
                  <circle cx="160" cy="106" r="36" fill={field} />
                  <circle cx="160" cy="106" r="36" fill="none" stroke={ink} strokeWidth="7" />
                  <circle cx="160" cy="106" r="14" fill={ink} />
                  <rect x="56" y="176" width="208" height="10" rx="2" fill={ink} />
                  <path d="M96 158H130M190 158H224" stroke={ink} strokeWidth="7" strokeLinecap="round" />
                </g>
              )}
              {variant === 'three' && (
                <g data-art-shapes="" data-art-variant="three">
                  <g stroke={ink} strokeWidth="6" strokeLinecap="round">
                    <path d="M160 4V18M104 14L112 28M216 14L208 28" />
                  </g>
                  <path
                    d="M78 176V100A82 82 0 0 1 242 100V176Z"
                    fill={panel}
                    stroke={ink}
                    strokeWidth="6"
                    strokeLinejoin="round"
                  />
                  <path d="M104 176V106A56 56 0 0 1 216 106V176" fill="none" stroke={ink} strokeWidth="5" />
                  <path
                    d="M130 176V114A30 30 0 0 1 190 114V176"
                    fill="none"
                    stroke={ink}
                    strokeWidth="5"
                    strokeDasharray="1 9"
                    strokeLinecap="round"
                  />
                  <circle cx="160" cy="110" r="13" fill={ink} />
                  <rect x="56" y="176" width="208" height="10" rx="2" fill={ink} />
                  <rect x="86" y="176" width="30" height="10" fill={panel} />
                  <rect x="204" y="176" width="30" height="10" fill={panel} />
                </g>
              )}
              {variant === 'four' && (
                <g data-art-shapes="" data-art-variant="four">
                  <path
                    d="M72 178V98A88 88 0 0 1 248 98V178Z"
                    fill={accent}
                    stroke={ink}
                    strokeWidth="5"
                    strokeLinejoin="round"
                  />
                  <circle cx="160" cy="116" r="52" fill={panel} stroke={ink} strokeWidth="5" />
                  <path d="M116 100H204M110 116H210M118 132H202" stroke={ink} strokeWidth="6" />
                  <circle cx="180" cy="64" r="20" fill={accent} stroke={ink} strokeWidth="5" />
                  <circle cx="98" cy="70" r="8" fill={panel} stroke={ink} strokeWidth="4" />
                  <circle cx="228" cy="84" r="7" fill={ink} />
                  <rect x="58" y="178" width="204" height="9" rx="2" fill={ink} />
                  <rect x="80" y="164" width="40" height="7" rx="1" fill={panel} stroke={ink} strokeWidth="3" />
                  <rect x="200" y="164" width="40" height="7" rx="1" fill={panel} stroke={ink} strokeWidth="3" />
                </g>
              )}
            </svg>
            <RegistrationMark className="left-0 top-0 lg:h-7 lg:w-7" ink={ink} />
            <RegistrationMark className="right-0 top-0 lg:h-7 lg:w-7" ink={ink} />
            <span
              data-zone="stamp"
              className="absolute -bottom-0.5 right-0 inline-flex -rotate-[8deg] items-baseline gap-[0.3em] whitespace-nowrap rounded-[3px] border-2 px-2 py-0.5 font-display text-[1.1rem] font-bold leading-none shadow-[2px_2px_0px_0px_currentColor] lg:-bottom-1 lg:px-3 lg:py-1 lg:text-[1.5rem] lg:shadow-[3px_3px_0px_0px_currentColor]"
              style={{ backgroundColor: stamp.fill, color: stamp.ink, borderColor: stamp.ink }}
            >
              <span>Free</span>{' '}<span>entry</span>
            </span>
          </div>
        </div>

        <h4
          dir="auto"
          data-zone="headline"
          className="mt-1.5 min-w-0 font-headline text-[1.95rem] font-extrabold leading-[0.88] tracking-[-0.05em] [overflow-wrap:anywhere] lg:mt-1 lg:text-[2.5rem] lg:leading-[0.86]"
          style={{ backgroundColor: head.fill, color: head.ink }}
        >
          {headline === PROOF_HEADLINES.poster ? (
            <>
              {'The '}
              <br />
              Paper Fair
            </>
          ) : (
            headline
          )}
        </h4>

        <div
          data-zone="info"
          className="mt-1.5 flex min-w-0 flex-col gap-0.5 rounded-[2px] border-2 px-2.5 py-1 lg:mt-1 lg:gap-0.5 lg:px-3.5 lg:py-0.5"
          style={{
            backgroundColor: info.fill,
            color: info.ink,
            borderColor: info.ink,
            boxShadow: `2px 2px 0px 0px ${info.ink}`,
          }}
        >
          <p className="font-title text-label-lg font-semibold [overflow-wrap:anywhere] lg:text-title-md lg:leading-5">
            Three days of presses, paper and type.
          </p>
          <p className="font-body text-label-sm [overflow-wrap:anywhere] lg:text-body-md lg:leading-5">
            Talks, demonstrations and a Saturday print swap.
          </p>
        </div>
      </div>

      <InkStrip fill={dates.fill} ink={dates.ink} colors={colors} compact />
    </div>
  );
}
