import { useEffect, type ReactNode } from 'react';
import { confetti } from './confetti';

export function Sheet({ title, onClose, children, footer, still }: {
  title: string; onClose: () => void; children: ReactNode; footer?: ReactNode;
  still?: boolean; // skip the open animation (switching view ↔ edit)
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    document.body.classList.add('locked');
    return () => { document.removeEventListener('keydown', onKey); document.body.classList.remove('locked'); };
  }, [onClose]);
  return (
    <div className={'backdrop' + (still ? ' still' : '')} onClick={onClose}>
      <div className="sheet" role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()}>
        <div className="sheet-head">
          <h2>{title}</h2>
          <button className="icon-btn" onClick={onClose} aria-label="Close">✕</button>
        </div>
        <div className="sheet-body">{children}</div>
        {footer && <div className="sheet-foot">{footer}</div>}
      </div>
    </div>
  );
}

export function Check({ checked, onChange, label, disabled, celebrate = true }: {
  checked: boolean; onChange: (el: HTMLButtonElement) => void; label: string; disabled?: boolean;
  celebrate?: boolean; // confetti when ticked
}) {
  return (
    <button className={'check' + (checked ? ' on' : '')} role="checkbox" aria-checked={checked}
      aria-label={label} disabled={disabled}
      onClick={(e) => { if (!checked && celebrate) confetti(e.currentTarget); onChange(e.currentTarget); }}>
      <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M5 10.5l3.2 3.2L15 7" /></svg>
    </button>
  );
}

export function Toggle({ checked, onChange, label, hint }: {
  checked: boolean; onChange: (v: boolean) => void; label: string; hint?: string;
}) {
  return (
    <label className="toggle-row">
      <span>{label}{hint && <small>{hint}</small>}</span>
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span className="switch" aria-hidden="true" />
    </label>
  );
}
