import type { CSSProperties } from 'react';
import type { Mode, Roles } from '../lib/color';

export default function LivePreview({ roles, mode }: { roles: Roles; mode: Mode }) {
  const style = {
    '--pv-bg': roles.background.hex,
    '--pv-surface': roles.surface.hex,
    '--pv-text': roles.text.hex,
    '--pv-accent': roles.accent.hex,
  } as CSSProperties;

  return (
    <div className="preview" style={style} data-mode={mode}>
      <div className="preview-inner">
        <p className="preview-eyebrow">Live preview · {mode}</p>
        <h3>Heading in a real interface</h3>
        <p className="preview-body">
          Body text shows how the palette behaves when it carries more than a few words.
        </p>
        <div className="preview-actions">
          <button type="button" className="preview-button">Primary button</button>
          <input className="preview-input" aria-label="Example input" placeholder="Example input" />
        </div>
        <div className="preview-alert" role="status">Alert · a notice surface using the accent colour</div>
      </div>
    </div>
  );
}
