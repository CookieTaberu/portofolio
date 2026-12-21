import { n4Data } from "./n4";
import { n5Data } from "./n5";
import type { ActiveJlptLevel, JlptLevel, JlptLevelData, LevelMeta } from "./types";

export const LEVEL_METAS: LevelMeta[] = [
  {
    level: "n5",
    code: "N5",
    status: "active",
    stageTitle: "First Notebook",
    jpTitle: "はじめのノート",
    tagline: "Core readings, counters, particle traps, and short daily notes.",
    accent: "mygo",
    plannedSyllabus: [
      "Irregular dates, time, and lookalike kanji pairs",
      "High-frequency counters and confused verb pairs",
      "Particle traps (は / が / に / で / を) & core conjugations",
      "Short notices, diaries, and sentence-order (★) drills",
    ],
  },
  {
    level: "n4",
    code: "N4",
    status: "active",
    stageTitle: "Rehearsal Room",
    jpTitle: "練習室の一歩",
    tagline: "Transitive pairs, keigo basics, compound grammar, and email reading.",
    accent: "rose",
    plannedSyllabus: [
      "Kanji compounds with rendaku and near-identical radicals",
      "Transitive vs. intransitive pairs and giving/receiving verbs",
      "Conditionals (たら / ば / と / なら), passive, and causative nuance",
      "Messages, essays, and multi-clue written comprehension",
    ],
  },
  {
    level: "n3",
    code: "N3",
    status: "coming-soon",
    stageTitle: "Bridge Stage",
    jpTitle: "橋のむこう",
    tagline: "Intermediate kanji compounds, formal written connectors, and mid-length prose.",
    accent: "grammar",
    plannedSyllabus: [
      "Multi-reading compound kanji and abstract vocabulary sets",
      "Written transitions, explanatory patterns, and nuance contrasts",
      "Formal emails, workplace notices, and opinion paragraphs",
      "Timed star-order and cloze-passage reading drills",
    ],
  },
  {
    level: "n2",
    code: "N2",
    status: "coming-soon",
    stageTitle: "Night Live",
    jpTitle: "夜のライブハウス",
    tagline: "Editorial vocabulary, dense sentence syntax, and comparative reading passages.",
    accent: "reading",
    plannedSyllabus: [
      "High-density newspaper kanji, prefixes, and four-character idioms",
      "Formal register grammar pairs and double-negative structures",
      "Dual-passage comparison and information-retrieval tasks",
      "Long-form essay argument tracking and tone inference",
    ],
  },
  {
    level: "n1",
    code: "N1",
    status: "coming-soon",
    stageTitle: "Final Encore",
    jpTitle: "終わらないアンコール",
    tagline: "Literary lexicon, subtle classical holdovers, and critical reading mastery.",
    accent: "vocab",
    plannedSyllabus: [
      "Rare kanji readings, subtle synonym distinctions, and figurative idioms",
      "Literary, legal, and classical-origin grammar expressions",
      "Integrated multi-author critique and thesis synthesis passages",
      "High-precision written mock drills with detailed distractors",
    ],
  },
];

const ACTIVE_LEVEL_DATA: Record<ActiveJlptLevel, JlptLevelData> = {
  n5: n5Data,
  n4: n4Data,
};

export function getLevelMeta(level: JlptLevel): LevelMeta {
  const found = LEVEL_METAS.find((meta) => meta.level === level);
  if (!found) {
    throw new Error(`Unknown JLPT level: ${level}`);
  }
  return found;
}

export function getActiveLevelData(level: ActiveJlptLevel): JlptLevelData {
  return ACTIVE_LEVEL_DATA[level];
}
