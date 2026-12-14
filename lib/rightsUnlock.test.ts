import { describe, expect, it } from 'vitest';
import {
  chapterDisplayNum,
  chapterFlow,
  chapterMark,
  RIGHTS_UNLOCK_CLICKS,
  RIGHTS_UNLOCK_PASSWORD,
} from './rightsUnlock';

describe('rightsUnlock chapter numbering', () => {
  it('잠금 시 B를 빼고 임장전→임장→임장후 순으로 1~5', () => {
    expect(chapterFlow(false)).toEqual(['A', 'D1', 'C', 'D2', 'F']);
    expect(chapterDisplayNum('A', false)).toBe(1);
    expect(chapterDisplayNum('B', false)).toBeNull();
    expect(chapterDisplayNum('D1', false)).toBe(2);
    expect(chapterDisplayNum('C', false)).toBe(3);
    expect(chapterDisplayNum('D2', false)).toBe(4);
    expect(chapterDisplayNum('F', false)).toBe(5);
    expect(chapterMark('C', '임장 준비', false)).toBe('제3장 · 임장 준비');
  });

  it('해제 시 권리분석 포함 1~6장', () => {
    expect(chapterFlow(true)).toEqual(['A', 'B', 'D1', 'C', 'D2', 'F']);
    expect(chapterDisplayNum('B', true)).toBe(2);
    expect(chapterDisplayNum('D1', true)).toBe(3);
    expect(chapterDisplayNum('D2', true)).toBe(5);
    expect(chapterDisplayNum('F', true)).toBe(6);
    expect(chapterMark('D2', '임장후 입찰가 계산', true)).toBe(
      '제5장 · 임장후 입찰가 계산',
    );
  });

  it('비밀 해제 상수', () => {
    expect(RIGHTS_UNLOCK_CLICKS).toBe(5);
    expect(RIGHTS_UNLOCK_PASSWORD).toBe('6840');
  });
});
