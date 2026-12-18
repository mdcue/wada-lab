import { useEffect, useState } from 'react';
import {
  assignRoles,
  contrast,
  type Combo,
  type Mode,
  type RoleName,
  type Roles,
} from '../lib/color';
import type { RoleTokens } from '../lib/export';
import ContrastMatrix from './ContrastMatrix';
import CopyButton from './CopyButton';
import ExportPanel from './ExportPanel';
import LivePreview from './LivePreview';

const roleNames: RoleName[] = ['background', 'surface', 'text', 'accent'];
const initialRoles = (combo: Combo, mode: Mode): Record<RoleName, string> => {
  const assigned = assignRoles(combo.colors, mode);
  return Object.fromEntries(roleNames.map((name) => [name, assigned[name].name])) as Record<RoleName, string>;
};

export default function Detail({
  combo,
  mode,
  onModeChange,
  onBack,
  isSaved,
  onToggleSave,
  onShare,
  onSurprise,
}: {
  combo: Combo;
  mode: Mode;
  onModeChange: (mode: Mode) => void;
  onBack: () => void;
  isSaved: boolean;
  onToggleSave: () => void;
  onShare: () => void;
  onSurprise: () => void;
}) {
  const [overrides, setOverrides] = useState<Record<RoleName, string>>(() => initialRoles(combo, mode));

  useEffect(() => setOverrides(initialRoles(combo, mode)), [combo, mode]);

  const base = assignRoles(combo.colors, mode);
  const roles = Object.fromEntries(
    roleNames.map((name) => [
      name,
      combo.colors.find((color) => color.name === overrides[name]) ?? base[name],
    ]),
  ) as Roles;
  const tokensFor = (target: Mode): RoleTokens => {
    const assigned = assignRoles(combo.colors, target);
    return Object.fromEntries(
      roleNames.map((name) => [
        name,
        (combo.colors.find((color) => color.name === overrides[name]) ?? assigned[name]).hex,
      ]),
    ) as RoleTokens;
  };

  const textRatio = contrast(roles.text.hex, roles.background.hex);
  const whiteRatio = contrast('#ffffff', roles.background.hex);
  const blackRatio = contrast('#111314', roles.background.hex);

  return (
    <div className="detail">
      <div className="detail-head">
        <button type="button" className="back" onClick={onBack}>← Back to grid</button>
        <h1>Combination #{String(combo.id).padStart(3, '0')}</h1>
        <div className="detail-actions">
          <button type="button" className="copy" aria-pressed={isSaved} onClick={onToggleSave}>
            {isSaved ? 'Saved' : 'Save'}
          </button>
          <button type="button" className="copy" onClick={onShare}>Copy link</button>
          <button type="button" className="copy" onClick={onSurprise}>Surprise me</button>
        </div>
      </div>

      <div className="detail-columns">
        <div className="detail-left">
          <section className="swatch-panel">
            <div className="section-head">
              <h2>Swatches</h2>
              <p>Values come from colors.json. Click a hex to copy it.</p>
            </div>
            {combo.colors.map((color) => (
              <div className="swatch-row" key={color.name}>
                <span className="swatch-block" style={{ backgroundColor: color.hex }} aria-hidden="true" />
                <div className="swatch-info">
                  <strong>{color.name}</strong>
                  <div className="swatch-values">
                    <code>{color.hex}</code>
                    <span>rgb {color.rgb.join(', ')}</span>
                    <span>cmyk {color.cmyk.join(' / ')}</span>
                  </div>
                  <CopyButton text={color.hex} label={color.hex} className="copy-hex" />
                </div>
              </div>
            ))}
            {combo.count === 2 && <p className="filter-note">Two-colour set: accents reuse the text colour.</p>}
          </section>

          <section className="roles">
            <div className="section-head">
              <h2>Roles</h2>
              <p>Swapped by lightness by default. Change any role and the preview and exports follow.</p>
            </div>
            {roleNames.map((name) => (
              <label className="role-row" key={name}>
                <span>{name}</span>
                <select
                  value={roles[name].name}
                  onChange={(e) => setOverrides((prev) => ({ ...prev, [name]: e.target.value }))}
                >
                  {combo.colors.map((color) => <option key={color.name} value={color.name}>{color.name}</option>)}
                </select>
                <span className="swatch-dot" style={{ backgroundColor: roles[name].hex }} aria-hidden="true" />
                <code>{roles[name].hex}</code>
              </label>
            ))}
          </section>

          <section className="matrix-panel">
            <ContrastMatrix colors={combo.colors} />
          </section>

          {textRatio < 4.5 && (
            <section className="fix-hint">
              <h2>Text on background fails AA ({textRatio.toFixed(2)} : 1)</h2>
              <p>
                On this background, white text is {whiteRatio.toFixed(2)} : 1 and black text is{' '}
                {blackRatio.toFixed(2)} : 1.
                {' '}
                {whiteRatio >= 4.5
                  ? 'White text would pass AA.'
                  : blackRatio >= 4.5
                    ? 'Black text would pass AA.'
                    : 'Neither black nor white text reaches 4.5 : 1.'}
              </p>
            </section>
          )}
        </div>

        <div className="detail-right">
          <section className="preview-panel">
            <div className="section-head">
              <h2>Live preview</h2>
              <div className="segmented" role="group" aria-label="Preview theme">
                {(['light', 'dark'] as Mode[]).map((value) => (
                  <button
                    key={value}
                    type="button"
                    className={mode === value ? 'is-on' : ''}
                    aria-pressed={mode === value}
                    onClick={() => onModeChange(value)}
                  >
                    {value}
                  </button>
                ))}
              </div>
            </div>
            <LivePreview roles={roles} mode={mode} />
            <p className="ratio-line">Text on background: {textRatio.toFixed(2)} : 1</p>
          </section>

          <ExportPanel light={tokensFor('light')} dark={tokensFor('dark')} />
        </div>
      </div>
    </div>
  );
}
