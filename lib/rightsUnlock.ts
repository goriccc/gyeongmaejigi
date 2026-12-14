/** 권리분석 메뉴 잠금 — 로컬 기기에서만 해제 */

export const RIGHTS_UNLOCK_STORAGE_KEY = 'gyeongmaejigi:rights-unlock';
export const RIGHTS_UNLOCK_PASSWORD = '6840';
export const RIGHTS_UNLOCK_CLICKS = 5;

/** D1=임장전 입찰가, D2=임장후 입찰가 */
export type VisibleChapter = 'A' | 'B' | 'D1' | 'C' | 'D2' | 'F';

const FLOW_UNLOCKED: VisibleChapter[] = ['A', 'B', 'D1', 'C', 'D2', 'F'];
const FLOW_LOCKED: VisibleChapter[] = ['A', 'D1', 'C', 'D2', 'F'];

export function readRightsUnlocked(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(RIGHTS_UNLOCK_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

export function writeRightsUnlocked(unlocked: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    if (unlocked) {
      window.localStorage.setItem(RIGHTS_UNLOCK_STORAGE_KEY, '1');
    } else {
      window.localStorage.removeItem(RIGHTS_UNLOCK_STORAGE_KEY);
    }
  } catch {
    /* ignore quota / private mode */
  }
}

export function chapterFlow(unlocked: boolean): VisibleChapter[] {
  return unlocked ? FLOW_UNLOCKED : FLOW_LOCKED;
}

/** 공개 목차 기준 장 번호 (1부터). 잠금 시 B는 null */
export function chapterDisplayNum(
  chapter: VisibleChapter,
  unlocked: boolean,
): number | null {
  const idx = chapterFlow(unlocked).indexOf(chapter);
  return idx >= 0 ? idx + 1 : null;
}

export function chapterMark(
  chapter: VisibleChapter,
  title: string,
  unlocked: boolean,
): string {
  const n = chapterDisplayNum(chapter, unlocked);
  if (n == null) return title;
  return `제${n}장 · ${title}`;
}
