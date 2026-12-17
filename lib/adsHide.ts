/** 애드센스 숨김 — 로컬 브라우저에서만 적용 */

export const ADS_HIDE_STORAGE_KEY = 'gyeongmaejigi:ads-hidden';
export const ADS_HIDE_PASSWORD = '6840';
export const ADS_HIDE_CLICKS = 5;
export const ADS_HIDE_HTML_ATTR = 'data-ads-hidden';

export function readAdsHidden(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(ADS_HIDE_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

export function writeAdsHidden(hidden: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    if (hidden) {
      window.localStorage.setItem(ADS_HIDE_STORAGE_KEY, '1');
    } else {
      window.localStorage.removeItem(ADS_HIDE_STORAGE_KEY);
    }
  } catch {
    /* ignore quota / private mode */
  }
  applyAdsHiddenAttr(hidden);
}

export function applyAdsHiddenAttr(hidden: boolean): void {
  if (typeof document === 'undefined') return;
  if (hidden) {
    document.documentElement.setAttribute(ADS_HIDE_HTML_ATTR, '1');
  } else {
    document.documentElement.removeAttribute(ADS_HIDE_HTML_ATTR);
  }
}
