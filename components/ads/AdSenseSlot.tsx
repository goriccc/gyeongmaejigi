'use client';

import { useEffect, useRef, useState } from 'react';

const ADSENSE_CLIENT = 'ca-pub-3698932552006269';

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
 * 게재 시 상·하 여백 유지, 미게재(unfilled)면 슬롯 자체를 숨겨 빈 간격이 남지 않음.
 */
export function AdSenseSlot({ slot, label }: Props) {
  const rootRef = useRef<HTMLDivElement>(null);
  const insRef = useRef<HTMLModElement>(null);
  const [unfilled, setUnfilled] = useState(false);

  useEffect(() => {
    const el = insRef.current;
    if (!el) return;
    if (el.getAttribute('data-adsbygoogle-status')) return;

    try {
      (window.adsbygoogle = window.adsbygoogle || []).push({});
    } catch {
      setUnfilled(true);
    }
  }, [slot]);

  useEffect(() => {
    const target = insRef.current;
    if (!target) return;

    function syncStatus() {
      const node = insRef.current;
      if (!node) return;
      const status = node.getAttribute('data-ad-status');
      if (status === 'unfilled') {
        setUnfilled(true);
        return;
      }
      if (status === 'filled') {
        setUnfilled(false);
      }
    }

    syncStatus();
    const observer = new MutationObserver(syncStatus);
    observer.observe(target, {
      attributes: true,
      attributeFilter: ['data-ad-status', 'data-adsbygoogle-status'],
    });

    // 미응답·차단 시 빈 여백이 남지 않도록 접기
    const timer = window.setTimeout(() => {
      const node = insRef.current;
      if (!node || node.getAttribute('data-ad-status') !== 'filled') {
        setUnfilled(true);
      }
    }, 5000);

    return () => {
      observer.disconnect();
      window.clearTimeout(timer);
    };
  }, [slot]);

  if (unfilled) return null;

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
