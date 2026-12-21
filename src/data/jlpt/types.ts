export type JlptLevel = "n5" | "n4" | "n3" | "n2" | "n1";
export type ActiveJlptLevel = "n5" | "n4";
export type StudyModuleId = "kanji" | "vocab" | "grammar" | "reading" | "drills";

export type ExampleSentence = {
  jp: string;
  en: string;
  note?: string;
};

export type KanjiTrapItem = {
  id: string;
  target: string;
  reading: string;
  meaning: string;
  category: "irregular-reading" | "counter" | "lookalike" | "ateji";
  trapWarning: string;
  lookalike?: string;
  mnemonic: string;
  examples: ExampleSentence[];
};

export type VocabTrapItem = {
  id: string;
  term: string;
  reading: string;
  meaning: string;
  pairOrGroup: "pair" | "counter" | "adverb" | "verb-usage";
  trapWarning: string;
  contrast?: string;
  examples: ExampleSentence[];
};

export type GrammarTrapItem = {
  id: string;
  pattern: string;
  meaning: string;
  formation: string;
  whyHard: string;
  contrastPoint: string;
  examples: ExampleSentence[];
};

export type ReadingQuestion = {
  id: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
};

export type ReadingPassage = {
  id: string;
  title: string;
  format: "notice" | "email" | "essay" | "diary";
  paragraphs: string[];
  translation: string;
  strategyTip: string;
  questions: ReadingQuestion[];
};

export type DrillQuestion = {
  id: string;
  kind: "kanji" | "vocab" | "grammar" | "star-order";
  prompt: string;
  sentence?: string;
  options: string[];
  correctIndex: number;
  explanation: string;
};

export type JlptLevelData = {
  level: ActiveJlptLevel;
  code: "N5" | "N4";
  stageTitle: string;
  jpSubtitle: string;
  description: string;
  focusSummary: string;
  totalStudyItems: number;
  kanjiTraps: KanjiTrapItem[];
  vocabTraps: VocabTrapItem[];
  grammarTraps: GrammarTrapItem[];
  readings: ReadingPassage[];
  drills: DrillQuestion[];
};

export type LevelMeta = {
  level: JlptLevel;
  code: "N5" | "N4" | "N3" | "N2" | "N1";
  status: "active" | "coming-soon";
  stageTitle: string;
  jpTitle: string;
  tagline: string;
  accent: "mygo" | "rose" | "grammar" | "reading" | "vocab";
  plannedSyllabus: string[];
};
