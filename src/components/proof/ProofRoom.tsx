import { useEffect, useId, useState, type ReactNode } from 'react';
import type { RoleName, Roles } from '../../lib/color';
import {
  evaluateProof,
  HEADLINE_MAX,
  PROOF_AA_RATIO,
  PROOF_HEADLINES,
  PROOF_SCENE_IDS,
  PROOF_SCENES,
  proofHeadline,
  proofInksLine,
  proofResultMessage,
  shuffleRoles,
  type ProofScene,
  type ProofTextMode,
} from '../../lib/proof';
import { Hint } from '../Hint';
import { Icon } from '../Icon';
import PosterScene from './PosterScene';
import WebsiteScene from './WebsiteScene';

const roleNames: RoleName[] = ['background', 'surface', 'text', 'accent'];

const actionClass =
  'inline-flex items-center justify-center gap-gutter-xs min-h-10 px-gutter-sm py-gutter-xs rounded font-label text-label-sm border border-light-on-surface dark:border-dark-outline bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container-high focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary disabled:cursor-not-allowed disabled:opacity-45 disabled:hover:bg-light-surface-container-lowest dark:disabled:hover:bg-dark-surface-container';

const segmentClass = (active: boolean) =>
  `min-h-10 px-gutter-sm py-gutter-xs rounded font-label text-label-sm border transition-colors duration-state-change ease-state-change focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary ${
    active
      ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary border-light-primary dark:border-dark-primary'
      : 'bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant border-light-outline-variant dark:border-dark-outline-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
  }`;

export default function ProofRoom({
  roles,
  colors,
  onApplyRoles,
  onReset,
  resetSeq,
  children,
}: {
  roles: Roles;
  colors: readonly { name: string; hex: string }[];
  onApplyRoles: (roles: Roles) => void;
  onReset: () => void;
  resetSeq: number;
  children: ReactNode;
}) {
  const [scene, setScene] = useState<ProofScene>('website');
  const [drafts, setDrafts] = useState<Record<ProofScene, string>>({ website: '', poster: '' });
  const [textMode, setTextMode] = useState<ProofTextMode>('readable');
  const headlineId = useId();
  const helperId = useId();
  const countId = useId();

  // Reset returns the proof to Readable; the draft stays put.
  useEffect(() => {
    setTextMode('readable');
  }, [resetSeq]);

  const draft = drafts[scene];
  const headline = proofHeadline(draft, scene);
  const result = evaluateProof(scene, roles, textMode);
  const shuffled = shuffleRoles(roles);
  const canShuffle = roleNames.some((name) => shuffled[name].hex !== roles[name].hex);
  const hasPaletteFailure = result.zones.some((zone) => zone.paletteRatio < PROOF_AA_RATIO);

  return (
    <section aria-label="Proof Room" className="flex min-w-0 flex-col gap-gutter-xs">
      <div className="flex min-w-0 flex-wrap items-center justify-between gap-x-gutter-md gap-y-gutter-sm">
          <div className="flex min-w-0 flex-col gap-0.5 sm:flex-row sm:flex-wrap sm:items-baseline sm:gap-x-gutter-sm">
            <div className="flex items-center gap-gutter-xs">
              <h3 className="font-headline text-headline-md font-bold text-light-on-surface dark:text-dark-on-surface">
                Proof Room
              </h3>
              <Hint
                text="Shuffle colours and Reset colours only rearrange the roles of this palette; they never change its colours. Studio black #000000 and studio white #FFFFFF may be used for text when the palette's own colours are too faint, and they are not Wada colours."
                label="About the Proof Room"
              />
            </div>
            <p className="hidden max-w-[62ch] font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant sm:block">
              See this palette on a sample website and poster. Edit the headline to try your words.
            </p>
          </div>
          <div role="group" aria-label="Proof actions" className="flex flex-wrap gap-gutter-sm">
            <button type="button" className={actionClass} disabled={!canShuffle} onClick={() => onApplyRoles(shuffled)}>
              <Icon name="shuffle" size={18} />
              <span>Shuffle colours</span>
            </button>
            <button type="button" className={actionClass} onClick={onReset}>
              <span>Reset colours</span>
            </button>
          </div>
      </div>

      <div
        className={
          scene === 'poster'
            ? 'flex min-w-0 flex-col gap-gutter-xs lg:grid lg:grid-cols-[minmax(0,26rem)_minmax(0,1fr)] lg:grid-rows-[auto_1fr] lg:items-start lg:gap-gutter-md'
            : 'contents'
        }
      >
        <div
          className={`flex min-w-0 flex-col gap-gutter-xs sm:flex-row sm:items-stretch sm:gap-gutter-sm ${
            scene === 'poster' ? 'lg:col-start-2 lg:row-start-1 lg:flex-col lg:gap-gutter-sm' : ''
          }`}
        >
          <div className="flex min-w-0 flex-1 flex-col gap-0.5 rounded border border-light-outline-variant bg-light-surface-container-lowest px-gutter-sm py-1 dark:border-dark-outline-variant dark:bg-dark-surface-container-low">
            <div className="flex min-w-0 flex-col gap-0.5 sm:flex-row sm:items-center sm:gap-gutter-sm">
              <label htmlFor={headlineId} className="shrink-0 font-label text-label-lg text-light-on-surface dark:text-dark-on-surface">
                Headline
              </label>
              <div className="relative min-w-0 flex-1">
                <input
                  id={headlineId}
                  type="text"
                  value={draft}
                  maxLength={HEADLINE_MAX}
                  dir="auto"
                  placeholder={PROOF_HEADLINES[scene]}
                  aria-describedby={`${helperId} ${countId}`}
                  onChange={(event) =>
                    setDrafts((current) => ({ ...current, [scene]: event.target.value.slice(0, HEADLINE_MAX) }))
                  }
                  className="min-h-10 w-full min-w-0 rounded-sm border border-light-outline bg-transparent py-gutter-xs pl-gutter-sm pr-14 font-headline text-title-md font-bold text-light-on-surface placeholder:text-light-on-surface-variant/60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary dark:border-dark-outline dark:text-dark-on-surface dark:placeholder:text-dark-on-surface-variant/60 dark:focus-visible:outline-dark-primary"
                />
                <span
                  id={countId}
                  className="pointer-events-none absolute right-gutter-sm top-1/2 -translate-y-1/2 font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant"
                >
                  {draft.length}/{HEADLINE_MAX}
                </span>
              </div>
            </div>
            <p id={helperId} className="sr-only font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant sm:not-sr-only">
              Up to 40 characters. Leave empty for the sample headline.
            </p>
          </div>

          <div className="flex min-w-0 shrink-0 flex-row items-center justify-between gap-gutter-sm rounded border border-light-outline-variant bg-light-surface-container-lowest px-gutter-sm py-1 dark:border-dark-outline-variant dark:bg-dark-surface-container-low sm:flex-col sm:items-stretch sm:justify-center sm:gap-1">
            <span className="shrink-0 whitespace-nowrap font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Proof scene
            </span>
            <div role="group" aria-label="Proof scene" className="flex flex-nowrap gap-gutter-xs sm:flex-wrap">
              {PROOF_SCENE_IDS.map((id) => (
                <button
                  key={id}
                  type="button"
                  aria-pressed={scene === id}
                  className={segmentClass(scene === id)}
                  onClick={() => setScene(id)}
                >
                  {PROOF_SCENES[id].name}
                </button>
              ))}
            </div>
          </div>
        </div>

      <div
        className={`wada-desk-bg relative overflow-hidden rounded-md border border-light-outline-variant dark:border-dark-outline-variant ${
          scene === 'poster'
            ? 'mx-auto w-full max-w-[34rem] p-3 lg:col-start-1 lg:row-span-2'
            : 'p-gutter-md sm:p-gutter-md'
        }`}
      >
        <div
          className={`relative mx-auto w-full min-w-0 ${scene === 'poster' ? 'max-w-[17.5rem] lg:max-w-[24rem]' : 'max-w-[46rem]'}`}
        >
          <span aria-hidden="true" className="pointer-events-none absolute -left-2 -top-2 h-3.5 w-3.5 border-l-2 border-t-2 border-light-on-surface dark:border-dark-on-surface" />
          <span aria-hidden="true" className="pointer-events-none absolute -right-2 -top-2 h-3.5 w-3.5 border-r-2 border-t-2 border-light-on-surface dark:border-dark-on-surface" />
          <span aria-hidden="true" className="pointer-events-none absolute -bottom-2 -left-2 h-3.5 w-3.5 border-b-2 border-l-2 border-light-on-surface dark:border-dark-on-surface" />
          <span aria-hidden="true" className="pointer-events-none absolute -bottom-2 -right-2 h-3.5 w-3.5 border-b-2 border-r-2 border-light-on-surface dark:border-dark-on-surface" />
          {scene === 'poster' ? (
            <PosterScene result={result} roles={roles} headline={headline} colors={colors} />
          ) : (
            <WebsiteScene result={result} roles={roles} headline={headline} colors={colors} />
          )}
        </div>
      </div>

      <div className={`flex min-w-0 flex-col gap-gutter-xs rounded-sm border border-light-outline bg-light-surface-container-lowest p-gutter-sm shadow-[3px_3px_0px_0px_#EDE7DD] dark:border-dark-outline dark:bg-dark-surface-container-low dark:shadow-[3px_3px_0px_0px_#1C2022] ${
        scene === 'poster' ? 'lg:col-start-2 lg:row-start-2' : ''
      }`}>
        <div className="flex min-w-0 flex-wrap items-center justify-between gap-x-gutter-md gap-y-gutter-xs">
          <div className="flex min-w-0 flex-wrap items-baseline gap-x-gutter-sm gap-y-0.5">
            <h4 className="shrink-0 font-headline text-title-md font-bold text-light-on-surface dark:text-dark-on-surface">Proof slip</h4>
            <p className="min-w-0 font-mono text-mono-sm text-light-on-surface-variant [overflow-wrap:anywhere] dark:text-dark-on-surface-variant">
              {proofInksLine(result)}
            </p>
          </div>
          {hasPaletteFailure && (
            <div className="flex flex-wrap items-center gap-x-gutter-sm gap-y-gutter-xs">
              <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Text colour
              </span>
              <div role="group" aria-label="Text colour" className="flex flex-wrap gap-gutter-xs">
                <button type="button" aria-pressed={textMode === 'readable'} className={segmentClass(textMode === 'readable')} onClick={() => setTextMode('readable')}>
                  Readable
                </button>
                <button type="button" aria-pressed={textMode === 'palette'} className={segmentClass(textMode === 'palette')} onClick={() => setTextMode('palette')}>
                  Palette only
                </button>
              </div>
            </div>
          )}
        </div>
        <div className="border-t border-dashed border-light-outline-variant dark:border-dark-outline-variant" />
        <div className="flex min-w-0 flex-wrap items-baseline gap-x-gutter-xs gap-y-0.5">
          <div className="flex shrink-0 items-baseline gap-gutter-xs">
            <h5 className="font-title text-label-lg font-semibold text-light-on-surface dark:text-dark-on-surface">
              In this scene
            </h5>
            <Hint
              text="Every visible text area in this scene is checked for AA contrast at 4.5:1. When a palette colour is too faint, studio black #000000 or studio white #FFFFFF is used for text. They are studio inks, not Wada colours."
              label="About the proof result"
            />
          </div>
          <p
            role="status"
            aria-live="polite"
            aria-atomic="true"
            className="min-w-0 flex-1 basis-[24rem] font-body text-body-sm text-light-on-surface [overflow-wrap:anywhere] dark:text-dark-on-surface"
          >
            <span className="sr-only">{PROOF_SCENES[scene].name} scene. </span>
            {proofResultMessage(result)}
          </p>
        </div>
      </div>
      </div>

      <details className="group min-w-0 rounded border border-light-outline-variant bg-light-surface-container-lowest dark:border-dark-outline-variant dark:bg-dark-surface-container-low">
        <summary className="flex min-h-10 cursor-pointer list-none items-center gap-gutter-xs rounded px-gutter-sm py-gutter-xs font-label text-label-lg text-light-on-surface focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary dark:text-dark-on-surface dark:focus-visible:outline-dark-primary [&::-webkit-details-marker]:hidden">
          <span className="inline-flex -rotate-90 group-open:rotate-0" aria-hidden="true">
            <Icon name="expandMore" size={18} />
          </span>
          <span>Adjust colours</span>
        </summary>
        <div className="min-w-0 border-t border-light-outline-variant p-gutter-sm dark:border-dark-outline-variant sm:p-gutter-md">
          {children}
        </div>
      </details>
    </section>
  );
}
