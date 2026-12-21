"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { ActiveJlptLevel } from "@/data/jlpt/types";

const FURIGANA_STORAGE_KEY = "jp_study_furigana";
const MASTERY_STORAGE_KEYS: Record<ActiveJlptLevel, string> = {
  n5: "jp_study_mastery_n5",
  n4: "jp_study_mastery_n4",
};

type StudySettingsContextValue = {
  showFurigana: boolean;
  toggleFurigana: () => void;
  isMastered: (level: ActiveJlptLevel, itemId: string) => boolean;
  toggleMastered: (level: ActiveJlptLevel, itemId: string) => void;
  getMasteredCount: (level: ActiveJlptLevel) => number;
  resetLevelProgress: (level: ActiveJlptLevel) => void;
};

const StudySettingsContext = createContext<StudySettingsContextValue | null>(null);

function parseMasterySet(raw: string | null): Set<string> {
  if (!raw) return new Set<string>();
  try {
    const parsed: unknown = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return new Set(parsed.filter((v): v is string => typeof v === "string"));
    }
  } catch {
    // Ignore malformed storage data
  }
  return new Set<string>();
}

export function StudySettingsProvider({ children }: { children: ReactNode }) {
  const [showFurigana, setShowFurigana] = useState<boolean>(true);
  const [mastery, setMastery] = useState<Record<ActiveJlptLevel, Set<string>>>(() => ({
    n5: new Set<string>(),
    n4: new Set<string>(),
  }));
  const [hydrated, setHydrated] = useState<boolean>(false);

  useEffect(() => {
    try {
      const savedFurigana = window.localStorage.getItem(FURIGANA_STORAGE_KEY);
      if (savedFurigana === "off") {
        setShowFurigana(false);
      } else if (savedFurigana === "on") {
        setShowFurigana(true);
      }

      setMastery({
        n5: parseMasterySet(window.localStorage.getItem(MASTERY_STORAGE_KEYS.n5)),
        n4: parseMasterySet(window.localStorage.getItem(MASTERY_STORAGE_KEYS.n4)),
      });
    } catch {
      // localStorage unavailable (e.g. restricted browsing)
    } finally {
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(FURIGANA_STORAGE_KEY, showFurigana ? "on" : "off");
    } catch {
      // ignore
    }
  }, [showFurigana, hydrated]);

  const toggleFurigana = useCallback(() => {
    setShowFurigana((prev) => !prev);
  }, []);

  const isMastered = useCallback(
    (level: ActiveJlptLevel, itemId: string) => mastery[level].has(itemId),
    [mastery],
  );

  const toggleMastered = useCallback((level: ActiveJlptLevel, itemId: string) => {
    setMastery((prev) => {
      const nextSet = new Set(prev[level]);
      if (nextSet.has(itemId)) {
        nextSet.delete(itemId);
      } else {
        nextSet.add(itemId);
      }
      try {
        window.localStorage.setItem(
          MASTERY_STORAGE_KEYS[level],
          JSON.stringify(Array.from(nextSet)),
        );
      } catch {
        // ignore
      }
      return {
        ...prev,
        [level]: nextSet,
      };
    });
  }, []);

  const getMasteredCount = useCallback(
    (level: ActiveJlptLevel) => mastery[level].size,
    [mastery],
  );

  const resetLevelProgress = useCallback((level: ActiveJlptLevel) => {
    setMastery((prev) => {
      try {
        window.localStorage.setItem(MASTERY_STORAGE_KEYS[level], JSON.stringify([]));
      } catch {
        // ignore
      }
      return {
        ...prev,
        [level]: new Set<string>(),
      };
    });
  }, []);

  const value = useMemo<StudySettingsContextValue>(
    () => ({
      showFurigana,
      toggleFurigana,
      isMastered,
      toggleMastered,
      getMasteredCount,
      resetLevelProgress,
    }),
    [
      showFurigana,
      toggleFurigana,
      isMastered,
      toggleMastered,
      getMasteredCount,
      resetLevelProgress,
    ],
  );

  return (
    <StudySettingsContext.Provider value={value}>
      {children}
    </StudySettingsContext.Provider>
  );
}

export function useStudySettings(): StudySettingsContextValue {
  const ctx = useContext(StudySettingsContext);
  if (!ctx) {
    throw new Error("useStudySettings must be used within a StudySettingsProvider");
  }
  return ctx;
}
