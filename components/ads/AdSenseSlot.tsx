'use client';

import { useEffect, useRef, useState } from 'react';
import { useAdsHide } from '@/lib/hooks/useAdsHide';

const ADSENSE_CLIENT = 'ca-pub-3698932552006269';
/** AdSense 응답이 느릴 수 있어, 빈 슬롯만 늦게 접음 */
const EMPTY_COLLAPSE_MS = 20_000;
const EMPTY_MIN_HEIGHT_PX = 40;

declare global {
  interface Window {
    adsbygoogle?: Record<string, unknown>[];
  }
}

type Props = {
  slot: string;
  /** 슬롯 식별용 (DOM data 속성) */
  label?: string;
};

/**
 * 애드센스 유닛. 스크립트는 root layout에서 1회 로드.
 * data-ad-status=unfilled 이거나, 오래도록 높이 없는 빈 슬롯만 숨김.
 * (늦게 채워지는 광고를 타임아웃으로 지우지 않음)
 */
export function AdSenseSlot({ slot, label }: Props) {
  const { hidden, hydrated } = useAdsHide();
  const rootRef = useRef<HTMLDivElement>(null);
  const insRef = useRef<HTMLModElement>(null);
  const [unfilled, setUnfilled] = useState(false);
  const adsOff = hidden;

  useEffect(() => {
    if (adsOff) return;
    const el = insRef.current;
    if (!el) return;
    if (el.getAttribute('data-adsbygoogle-status')) return;

    try {
      (window.adsbygoogle = window.adsbygoogle || []).push({});
    } catch {
      setUnfilled(true);
    }
  }, [slot, adsOff, hydrated]);

  useEffect(() => {
    if (adsOff) return;
    const target = insRef.current;
    if (!target) return;

    function syncStatus() {
      const node = insRef.current;
      if (!node) return;
      const status = node.getAttribute('data-ad-status');
      // 애드센스가 명시적으로 미게재할 때만 즉시 접기
      if (status === 'unfilled') {
        setUnfilled(true);
      }
    }

    syncStatus();
    const observer = new MutationObserver(syncStatus);
    observer.observe(target, {
      attributes: true,
      attributeFilter: ['data-ad-status', 'data-adsbygoogle-status'],
    });

    // 차단·무응답으로 빈 칸만 남는 경우: 오래 기다린 뒤 높이 없으면 접기
    const timer = window.setTimeout(() => {
      const node = insRef.current;
      const root = rootRef.current;
      if (!node || !root) {
        setUnfilled(true);
        return;
      }
      if (node.getAttribute('data-ad-status') === 'filled') return;
      if (node.getAttribute('data-ad-status') === 'unfilled') {
        setUnfilled(true);
        return;
      }
      const height = Math.max(root.offsetHeight, node.offsetHeight);
      if (height < EMPTY_MIN_HEIGHT_PX) {
        setUnfilled(true);
      }
    }, EMPTY_COLLAPSE_MS);

    return () => {
      observer.disconnect();
      window.clearTimeout(timer);
    };
  }, [slot, adsOff, hydrated]);

  if (!hydrated || adsOff || unfilled) return null;

  return (
    <div
      ref={rootRef}
      className="adsense-slot"
      data-ad-label={label}
    >
      <ins
        ref={insRef}
        className="adsbygoogle"
        style={{ display: 'block' }}
        data-ad-client={ADSENSE_CLIENT}
        data-ad-slot={slot}
        data-ad-format="auto"
        data-full-width-responsive="true"
      />
    </div>
  );
}
