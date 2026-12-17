import { describe, expect, it } from 'vitest';
import {
  ADS_HIDE_CLICKS,
  ADS_HIDE_PASSWORD,
  ADS_HIDE_STORAGE_KEY,
} from './adsHide';

describe('adsHide constants', () => {
  it('비밀 숨김 상수', () => {
    expect(ADS_HIDE_CLICKS).toBe(5);
    expect(ADS_HIDE_PASSWORD).toBe('6840');
    expect(ADS_HIDE_STORAGE_KEY).toBe('gyeongmaejigi:ads-hidden');
  });
});
