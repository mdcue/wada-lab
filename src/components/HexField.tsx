import { useEffect, useState } from 'react';
import { normaliseHex } from '../lib/color';

/**
 * A hex input you can actually type into. It keeps what you are typing, applies a colour as soon as six digits
 * make one (or three-digit shorthand on Enter or when you leave the field), and puts the last good colour back
 * if you leave it half-finished.
 */
export default function HexField({
  value,
  onCommit,
  label,
  className = '',
}: {
  value: string;
  onCommit: (hex: string) => void;
  label: string;
  className?: string;
}) {
  const [draft, setDraft] = useState(value);
  const [editing, setEditing] = useState(false);

  useEffect(() => {
    if (!editing) setDraft(value);
  }, [value, editing]);

  const finish = () => {
    const hex = normaliseHex(draft);
    if (hex) {
      onCommit(hex);
      setDraft(hex);
    } else {
      setDraft(value);
    }
  };

  return (
    <input
      type="text"
      aria-label={label}
      aria-invalid={editing && draft !== '' && normaliseHex(draft) === null && draft.replace('#', '').length >= 6 ? true : undefined}
      value={draft}
      maxLength={7}
      spellCheck={false}
      autoComplete="off"
      onFocus={(event) => {
        setEditing(true);
        const field = event.currentTarget;
        // Select the whole code so typing replaces it. Deferred, because the click that focused the field would otherwise collapse the selection.
        requestAnimationFrame(() => field.select());
      }}
      onClick={(event) => event.currentTarget.select()}
      onChange={(event) => {
        const text = event.target.value;
        setDraft(text);
        const hex = normaliseHex(text);
        if (hex && text.replace('#', '').length === 6) onCommit(hex);
      }}
      onBlur={() => {
        finish();
        setEditing(false);
      }}
      onKeyDown={(event) => {
        if (event.key === 'Enter') finish();
        if (event.key === 'Escape') setDraft(value);
      }}
      className={className}
    />
  );
}
