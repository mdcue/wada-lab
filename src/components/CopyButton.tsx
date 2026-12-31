import { useEffect, useRef, useState } from 'react';
import { COPY_FAILED_MESSAGE } from '../lib/copy';

export default function CopyButton({
  text,
  label = 'Copy',
  className = '',
}: {
  text: string;
  label?: string;
  className?: string;
}) {
  const [state, setState] = useState<'idle' | 'copied' | 'failed'>('idle');
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const copy = async () => {
    window.clearTimeout(timer.current);
    try {
      await navigator.clipboard.writeText(text);
      setState('copied');
      timer.current = window.setTimeout(
        () => setState((current) => (current === 'copied' ? 'idle' : current)),
        1600,
      );
    } catch {
      setState('failed');
    }
  };

  return (
    <div className="flex min-w-0 flex-col items-start gap-gutter-xs">
      <button
        type="button"
        className={`inline-flex items-center justify-center min-h-10 px-gutter-md rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface font-label text-label-sm hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high transition-colors duration-state-change ease-state-change ${className}`}
        onClick={copy}
      >
        {state === 'copied' ? 'Copied' : label}
      </button>
      <span
        role="status"
        aria-live="polite"
        className={
          state === 'failed' ? 'font-body text-body-sm text-light-error dark:text-dark-error' : 'sr-only'
        }
      >
        {state === 'failed' ? COPY_FAILED_MESSAGE : state === 'copied' ? `${label} copied to clipboard` : ''}
      </span>
    </div>
  );
}
