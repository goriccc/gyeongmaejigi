'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  applyAdsHiddenAttr,
  readAdsHidden,
  writeAdsHidden,
} from '@/lib/adsHide';

type AdsHideContextValue = {
  hidden: boolean;
  hydrated: boolean;
  hide: () => void;
  show: () => void;
};

const AdsHideContext = createContext<AdsHideContextValue | null>(null);

export function AdsHideProvider({ children }: { children: ReactNode }) {
  const [hidden, setHidden] = useState(false);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    const next = readAdsHidden();
    setHidden(next);
    applyAdsHiddenAttr(next);
    setHydrated(true);
  }, []);

  const hide = useCallback(() => {
    writeAdsHidden(true);
    setHidden(true);
  }, []);

  const show = useCallback(() => {
    writeAdsHidden(false);
    setHidden(false);
  }, []);

  const value = useMemo<AdsHideContextValue>(
    () => ({ hidden, hydrated, hide, show }),
    [hidden, hydrated, hide, show],
  );

  return (
    <AdsHideContext.Provider value={value}>{children}</AdsHideContext.Provider>
  );
}

export function useAdsHide(): AdsHideContextValue {
  const ctx = useContext(AdsHideContext);
  if (!ctx) {
    throw new Error('useAdsHide must be used within AdsHideProvider');
  }
  return ctx;
}
