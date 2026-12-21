# 24. Known Limitations & Honest Disclaimers

> **Transparency Principle:** Users should know exactly what this platform does, what it intentionally omits, and where automated heuristics or open datasets fall short.

---

## 1. Deliberate Modality Exclusions (Text-Focused Only)

This is a **text-focused Japanese learning and partial JLPT preparation platform**. It **does not** include:

- Listening comprehension exercises or JLPT listening sections (`30m` N5, `35m` N4, `40m` N3, `50m` N2, `60m` N1)
- Spoken pronunciation audio, pitch-accent audio recordings, or shadowing tools
- Text-to-speech (TTS) or speech-to-text (STT)
- Microphone input or speaking assessments

Because listening accounts for roughly one-third of the official JLPT exam, completing this platform alone cannot substitute for listening preparation.

---

## 2. Exam Scoring & Official Affiliation Disclaimers

- **Not affiliated with official JLPT organizers:** This platform is independent and has zero affiliation with The Japan Foundation or Japan Educational Exchanges and Services (JEES).
- **No pass/fail or scaled score claims:** Official JLPT uses proprietary IRT scaled scoring (`0–180`) with sectional minimums across vocabulary/grammar, reading, and listening. Our mock exams report **raw written section accuracy and elapsed timing only**.
- **Unofficial JLPT level lists:** Since 2010, official JLPT vocabulary and kanji lists are not published. Level assignments derive from OpenJLPT (`0.3.0`) and community mappings (including Jonathan Waller's CC BY lists) and may differ from any given official test paper.
- **Legacy 4-level KANJIDIC2 tags:** The `2,230` `<jlpt>` values in KANJIDIC2 reflect the pre-2010 4-level system (`1`–`4`) and are stored strictly separately as `historical_jlpt_4level`.

---

## 3. Linguistic & Algorithmic Limitations

- **Tokenization (`Intl.Segmenter("ja")`):** Built-in ICU segmentation is fast and dependency-free but occasionally splits compound verbs, proper nouns, or colloquial contractions differently from heavy morphological analyzers (e.g., MeCab/UniDic).
- **Heuristic text-level estimation:** The `/analyzer` estimated level (smallest JLPT level covering `>= 85%` of unique tokens) is an **informal heuristic**, not a validated readability formula or official JLPT grading. It ignores syntactic nesting, cultural idioms, and pragmatic nuance.
- **Rule-based de-inflection:** `conjugation.ts` covers standard and common irregular inflection chains accurately (`ichidan`, 9 `godan` endings, `godan-iku`, `suru`, `kuru`, `adj-i`/`いい`, `adj-na`, `copula`), but highly colloquial contractions (e.g., `食べちゃった`, `行かなきゃ`), dialectal forms, and archaic grammar may not always unwind to their canonical lemma.
- **Example-sentence gaps:** `566` of OpenJLPT's `7,811` vocabulary entries currently lack attached Tatoeba example sentences, and `11` lack a direct `jmdict_id`.
- **Typed free-response nuances:** Strict grading catches orthography errors cleanly, but valid synonymous English translations outside an item's listed JMdict/curriculum glosses may be marked incorrect.

---

## 4. Content Maturity & Translation Limitations

- **Original reading passages (`draft_original`):** The `18` graded reading passages (`4` N5, `4` N4, `4` N3, `3` N2, `3` N1) and their comprehension questions are newly authored and start in `draft_original` status pending native-speaker editorial review.
- **Indonesian glosses unavailable in JMdict `2025-03-29`:** Empirical post-ingest verification confirmed **`0` `<gloss xml:lang="ind">` glosses** exist in JMdict `2025-03-29` (the `6` `xml:lang="ind"` attributes are `<lsource xml:lang="ind"/>` loanword etymology tags). The `glosses_id_json` schema column is preserved for future Indonesian gloss sources; currently all `211,308` vocabulary entries serve English glosses.
- **Visual stroke diagrams vs handwriting recognition:** KanjiVG SVGs provide clean step-by-step visual stroke order guidance and interactive drill verification, not freehand calligraphic pressure/balance evaluation.

---

## 5. Deployment & Persistence Limitations

- **Read-only serverless storage (Vercel):** Serverless deployments cannot write to a persistent local SQLite file (`data/learner/learner.sqlite`). On Vercel, learner state lives in the browser (`IndexedDB` / `localStorage`) — clearing site data erases local progress unless the learner exports a JSON backup from `/settings`.
- **No built-in cloud account sync:** Cross-device progress synchronization currently uses manual JSON export/import rather than hosted authentication and a remote database.
- **Node.js `v24+` requirement:** Local/self-hosted execution relies on Node's built-in `node:sqlite` (`DatabaseSync`, verified on `v24.12.0`). Older Node LTS versions without `node:sqlite` are not supported.
- **Canonical database bundling size:** The compacted single-file `data/processed/japanese.sqlite` (full `211,308` vocabulary entries, `13,108` kanji, `6,984` KanjiVG stroke assets, `526` grammar patterns, external-content FTS5) is **`176.99 MB`** (`185,585,664` bytes). `outputFileTracingIncludes` bundles it alongside `/api/jp/**/*` for Vercel serverless functions; platform size limits must be monitored if future corpora expand substantially.
