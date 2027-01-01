import { letPageGo } from '../../utils/leaveGuard';

export const RESTORE_WAIT_MS = 15000;
const TRIED = 'istrong-restore-tried', WITHOUT = 'istrong-open-without';
const mark = (k: string): boolean => { try { sessionStorage.setItem(k, '1'); return sessionStorage.getItem(k) === '1'; } catch { return false; } };
const drop = (k: string): void => { try { sessionStorage.removeItem(k); } catch { } };
const has = (k: string): boolean => { try { return sessionStorage.getItem(k) === '1'; } catch { return false; } };

export const restoreTried = (): boolean => has(TRIED);
export function restoreAgain(): void { mark(TRIED); letPageGo(); window.location.reload(); }
export function openWithoutWork(): void {
  drop(TRIED); letPageGo();
  if (mark(WITHOUT)) window.location.reload(); else window.location.search = '?noprojects';
}
export const restoreDone = (): void => drop(TRIED);

let _without = false;
export function takeOpenWithout(): boolean { _without = has(WITHOUT); drop(WITHOUT); return _without; }
export const openedWithout = (): boolean => _without;
