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
  chapterDisplayNum,
  chapterFlow,
  chapterMark,
  readRightsUnlocked,
  writeRightsUnlocked,
  type VisibleChapter,
} from '@/lib/rightsUnlock';

type RightsUnlockContextValue = {
  unlocked: boolean;
  hydrated: boolean;
  unlock: () => void;
  lock: () => void;
  chapterNum: (chapter: VisibleChapter) => number | null;
  chapterMarkLabel: (chapter: VisibleChapter, title: string) => string;
  visibleChapters: VisibleChapter[];
};

const RightsUnlockContext = createContext<RightsUnlockContextValue | null>(
  null,
);

export function RightsUnlockProvider({ children }: { children: ReactNode }) {
  const [unlocked, setUnlocked] = useState(false);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setUnlocked(readRightsUnlocked());
    setHydrated(true);
  }, []);

  const unlock = useCallback(() => {
    writeRightsUnlocked(true);
    setUnlocked(true);
  }, []);

  const lock = useCallback(() => {
    writeRightsUnlocked(false);
    setUnlocked(false);
  }, []);

  const value = useMemo<RightsUnlockContextValue>(
    () => ({
      unlocked,
      hydrated,
      unlock,
      lock,
      chapterNum: (chapter) => chapterDisplayNum(chapter, unlocked),
      chapterMarkLabel: (chapter, title) =>
        chapterMark(chapter, title, unlocked),
      visibleChapters: chapterFlow(unlocked),
    }),
    [unlocked, hydrated, unlock, lock],
  );

  return (
    <RightsUnlockContext.Provider value={value}>
      {children}
    </RightsUnlockContext.Provider>
  );
}

export function useRightsUnlock(): RightsUnlockContextValue {
  const ctx = useContext(RightsUnlockContext);
  if (!ctx) {
    throw new Error('useRightsUnlock must be used within RightsUnlockProvider');
  }
  return ctx;
}
