import React, { useCallback, useEffect, useRef, useState } from 'react';
import { textBoxToStart } from '../shell/textFade';
import { TEXT_LIMITS } from './textLimits';
import { SMALL_FIX } from '../../game/smallFixSwitch';
import { useSettingUndo } from './settingUndo';

const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ');

const SPIN_HOLD_MS = 400;
const SPIN_REPEAT_MS = 60;

function decimalsOf(x: number): number {
  const s = String(x);
  const e = s.indexOf('e-');
  if (e >= 0) return Math.min(12, parseInt(s.slice(e + 2), 10) + ((s.slice(0, e).split('.')[1] ?? '').length));
  return Math.min(12, (s.split('.')[1] ?? '').length);
}

export function stepNumber(cur: number | null, dir: number, step: number, min?: number, max?: number): number {
  const lo = min ?? -Infinity, hi = max ?? Infinity;
  const base = Number.isFinite(lo) ? lo : 0;
  const s = step > 0 ? step : 1;
  if (cur == null || !Number.isFinite(cur)) return Math.min(hi, Math.max(lo, base));
  if ((dir > 0 && cur >= hi) || (dir < 0 && cur <= lo)) return cur;
  const n = (cur - base) / s;
  const k = dir > 0 ? Math.floor(n + 1e-9) + 1 : Math.ceil(n - 1e-9) - 1;
  const next = parseFloat((base + k * s).toFixed(Math.max(decimalsOf(s), decimalsOf(base))));
  return Math.min(hi, Math.max(lo, next));
}

export function useSpin(stepBy: (dir: number) => void, off?: boolean): (e: React.PointerEvent, dir: number) => void {
  const live = useRef(stepBy);
  live.current = stepBy;
  const timer = useRef(0);
  const stop = useCallback(() => { window.clearTimeout(timer.current); window.clearInterval(timer.current); timer.current = 0; }, []);
  useEffect(() => stop, [stop]);
  return useCallback((e: React.PointerEvent, dir: number) => {
    e.preventDefault();
    e.stopPropagation();
    if (off || e.button !== 0) return;
    stop();
    live.current(dir);
    timer.current = window.setTimeout(() => { timer.current = window.setInterval(() => live.current(dir), SPIN_REPEAT_MS); }, SPIN_HOLD_MS);
    const onVis = () => { if (document.visibilityState === 'hidden') end(); };
    const end = () => {
      stop(); window.removeEventListener('pointerup', end); window.removeEventListener('pointercancel', end);
      window.removeEventListener('blur', end); document.removeEventListener('visibilitychange', onVis);
    };
    window.addEventListener('pointerup', end);
    window.addEventListener('pointercancel', end);
    if (SMALL_FIX.R1022 !== 0) { window.addEventListener('blur', end); document.addEventListener('visibilitychange', onVis); }
  }, [off, stop]);
}

const SpinMark: React.FC<{ up?: boolean }> = ({ up }) => (
  <svg width="8" height="5" viewBox="0 0 8 5" aria-hidden="true">
    <path d={up ? 'M1 4.2 L4 0.8 L7 4.2 Z' : 'M1 0.8 L4 4.2 L7 0.8 Z'} fill="currentColor" stroke="currentColor" strokeWidth="0.8" strokeLinejoin="round" />
  </svg>
);

export const SpinArrows: React.FC<{ onSpin: (e: React.PointerEvent, dir: number) => void }> = ({ onSpin }) => (
  <span className="k-spin" onClick={e => e.stopPropagation()} onMouseDown={e => e.preventDefault()}>
    <button type="button" tabIndex={-1} aria-label="Up" onPointerDown={e => onSpin(e, 1)}><SpinMark up /></button>
    <button type="button" tabIndex={-1} aria-label="Down" onPointerDown={e => onSpin(e, -1)}><SpinMark /></button>
  </span>
);

function typeInto(el: HTMLInputElement, v: string): void {
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set?.call(el, v);
  el.dispatchEvent(new Event('input', { bubbles: true }));
}

export interface NumberBoxProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type' | 'step' | 'min' | 'max'> {
  step?: number;
  min?: number;
  max?: number;
  arrows?: boolean;
  keepText?: boolean;
  undoByOwner?: boolean;
}

export const NumberBox = React.forwardRef<HTMLInputElement, NumberBoxProps>(function NumberBox(
  { className, step, min, max, arrows = true, disabled, onKeyDown, inputMode, maxLength, keepText, undoByOwner, ...rest }, ref,
) {
  const ownChange = rest.onChange;
  const lastEv = useRef<React.ChangeEvent<HTMLInputElement> | null>(null);
  const earOff = SMALL_FIX.R1142 === 0 || undoByOwner === true || !ownChange;
  const ear = useSettingUndo<string>(String(rest.value ?? ''), (v) => {
    const e = lastEv.current; lastEv.current = null;
    ownChange?.(e ?? ({ target: { value: v }, currentTarget: { value: v }, stopPropagation: () => {} } as unknown as React.ChangeEvent<HTMLInputElement>));
  }, earOff);
  const doChange = (e: React.ChangeEvent<HTMLInputElement>) => { if (earOff) { ownChange?.(e); return; } lastEv.current = e; ear(e.target.value); };
  const [typed, setTyped] = useState<string | null>(null);
  const keep = SMALL_FIX.R1103 !== 0 && keepText === true;
  const own = useRef<HTMLInputElement | null>(null);
  const setRef = useCallback((el: HTMLInputElement | null) => {
    own.current = el;
    if (typeof ref === 'function') ref(el);
    else if (ref) (ref as React.MutableRefObject<HTMLInputElement | null>).current = el;
  }, [ref]);
  const stepBy = useCallback((dir: number, arrow = false) => {
    const el = own.current;
    if (!el || el.disabled) return;
    if (document.activeElement !== el) el.focus({ preventScroll: true });
    const cur = parseFloat(el.value.replace(/,/g, ''));
    const next = stepNumber(Number.isFinite(cur) ? cur : null, dir, step ?? 1, min, max);
    if (String(next) !== el.value) typeInto(el, String(next));
    if (arrow) textBoxToStart(el);
  }, [step, min, max]);
  const spin = useSpin((dir: number) => stepBy(dir, true), disabled);
  const keyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if ((e.key === 'ArrowUp' || e.key === 'ArrowDown') && !e.altKey && !e.ctrlKey && !e.metaKey) {
      e.preventDefault();
      stepBy(e.key === 'ArrowUp' ? 1 : -1);
    }
    onKeyDown?.(e);
  };
  const input = (cls: string | undefined) => (
    <input
      {...rest}
      {...(keep ? {
        value: typed !== null ? typed : rest.value,
        onChange: (e: React.ChangeEvent<HTMLInputElement>) => { setTyped(e.target.value); doChange(e); },
        onBlur: (e: React.FocusEvent<HTMLInputElement>) => { setTyped(null); rest.onBlur?.(e); },
      } : { onChange: doChange })}
      ref={setRef}
      type="text"
      inputMode={inputMode ?? 'decimal'}
      autoComplete="off"
      spellCheck={false}
      maxLength={maxLength ?? TEXT_LIMITS.NUMBER}
      disabled={disabled}
      onKeyDown={keyDown}
      className={cls}
    />
  );
  if (!arrows) return input(className);
  const padDown = (e: React.MouseEvent) => {
    if (e.target !== e.currentTarget || disabled) return;
    e.preventDefault();
    own.current?.focus();
  };
  return (
    <span className={cx('k-numbox', className)} data-off={disabled ? '' : undefined} data-kfade-row="" onMouseDown={padDown}>
      {input('k-numbox-in')}
      {!disabled && <SpinArrows onSpin={spin} />}
    </span>
  );
});
