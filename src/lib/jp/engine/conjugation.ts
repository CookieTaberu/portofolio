/**
 * Comprehensive Rule-Based Japanese Conjugation & De-inflection Engine.
 *
 * Forward `conjugate(surface, reading, verbClass)` supports:
 *   - ichidan
 *   - all 9 godan endings (u, ku, gu, su, tsu, nu, bu, mu, ru)
 *   - godan-iku (行く → 行って / 行った)
 *   - suru (する & noun+する compounds)
 *   - kuru (来る → 来て / 来た / こない)
 *   - adj-i (including irregular いい / 良い → よくない / よかった / よくて / よければ)
 *   - adj-na
 *   - copula (だ / です)
 *
 * Generates 16 forms:
 *   dictionary, polite, negative, past, negative_past, polite_negative,
 *   polite_past, te, potential, passive, causative, causative_passive,
 *   conditional_ba, volitional, imperative, desire_tai
 *
 * Reverse `deinflect(surface)` performs breadth-first multi-step rule inversion
 * returning ranked lemma candidates with transformation chains.
 */

export type VerbClass =
  | 'ichidan'
  | 'godan-u'
  | 'godan-ku'
  | 'godan-gu'
  | 'godan-su'
  | 'godan-tsu'
  | 'godan-nu'
  | 'godan-bu'
  | 'godan-mu'
  | 'godan-ru'
  | 'godan-iku'
  | 'suru'
  | 'kuru'
  | 'adj-i'
  | 'adj-na'
  | 'copula';

export type ConjugationForm =
  | 'dictionary'
  | 'polite'
  | 'negative'
  | 'past'
  | 'negative_past'
  | 'polite_negative'
  | 'polite_past'
  | 'te'
  | 'potential'
  | 'passive'
  | 'causative'
  | 'causative_passive'
  | 'conditional_ba'
  | 'volitional'
  | 'imperative'
  | 'desire_tai';

export interface ConjugatedForm {
  form: ConjugationForm;
  label: string;
  surface: string;
  reading: string;
  ruleSteps: string[];
  exceptionNote?: string;
}

export interface DeinflectionCandidate {
  lemma: string;
  chain: string[];
  readingHint?: string;
  confidence: number;
}

export const CONJUGATION_FORM_LABELS: Record<ConjugationForm, string> = {
  dictionary: 'Dictionary (Plain Non-Past)',
  polite: 'Polite (ます形)',
  negative: 'Negative (ない形)',
  past: 'Past (た形)',
  negative_past: 'Negative Past (なかった)',
  polite_negative: 'Polite Negative (ません)',
  polite_past: 'Polite Past (ました)',
  te: 'Te-form (て形)',
  potential: 'Potential (可能形)',
  passive: 'Passive (受身形)',
  causative: 'Causative (使役形)',
  causative_passive: 'Causative-Passive (使役受身形)',
  conditional_ba: 'Conditional (ば形)',
  volitional: 'Volitional (意向形)',
  imperative: 'Imperative (命令形)',
  desire_tai: 'Desire (たい形)',
};

export const ALL_CONJUGATION_FORMS: readonly ConjugationForm[] = [
  'dictionary',
  'polite',
  'negative',
  'past',
  'negative_past',
  'polite_negative',
  'polite_past',
  'te',
  'potential',
  'passive',
  'causative',
  'causative_passive',
  'conditional_ba',
  'volitional',
  'imperative',
  'desire_tai',
] as const;

interface GodanRow {
  dict: string;
  a: string;
  i: string;
  e: string;
  o: string;
  te: string;
  ta: string;
  causativePassiveShort?: string;
}

const GODAN_TABLE: Record<Exclude<VerbClass, 'ichidan' | 'suru' | 'kuru' | 'adj-i' | 'adj-na' | 'copula'>, GodanRow> = {
  'godan-u': { dict: 'う', a: 'わ', i: 'い', e: 'え', o: 'お', te: 'って', ta: 'った', causativePassiveShort: 'わされる' },
  'godan-ku': { dict: 'く', a: 'か', i: 'き', e: 'け', o: 'こ', te: 'いて', ta: 'いた', causativePassiveShort: 'かされる' },
  'godan-iku': { dict: 'く', a: 'か', i: 'き', e: 'け', o: 'こ', te: 'って', ta: 'った', causativePassiveShort: 'かされる' },
  'godan-gu': { dict: 'ぐ', a: 'が', i: 'ぎ', e: 'げ', o: 'ご', te: 'いで', ta: 'いだ', causativePassiveShort: 'がされる' },
  'godan-su': { dict: 'す', a: 'さ', i: 'し', e: 'せ', o: 'そ', te: 'して', ta: 'した' },
  'godan-tsu': { dict: 'つ', a: 'た', i: 'ち', e: 'て', o: 'と', te: 'って', ta: 'った', causativePassiveShort: 'たされる' },
  'godan-nu': { dict: 'ぬ', a: 'な', i: 'に', e: 'ね', o: 'の', te: 'んで', ta: 'んだ', causativePassiveShort: 'なされる' },
  'godan-bu': { dict: 'ぶ', a: 'ば', i: 'び', e: 'べ', o: 'ぼ', te: 'んで', ta: 'んだ', causativePassiveShort: 'ばされる' },
  'godan-mu': { dict: 'む', a: 'ま', i: 'み', e: 'め', o: 'も', te: 'んで', ta: 'んだ', causativePassiveShort: 'まされる' },
  'godan-ru': { dict: 'る', a: 'ら', i: 'り', e: 'れ', o: 'ろ', te: 'って', ta: 'った', causativePassiveShort: 'らされる' },
};

function makeForm(
  form: ConjugationForm,
  surface: string,
  reading: string,
  ruleSteps: string[],
  exceptionNote?: string
): ConjugatedForm {
  return {
    form,
    label: CONJUGATION_FORM_LABELS[form],
    surface,
    reading,
    ruleSteps,
    ...(exceptionNote ? { exceptionNote } : {}),
  };
}

function conjugateIchidan(surface: string, reading: string): ConjugatedForm[] {
  const stemS = surface.slice(0, -1);
  const stemR = reading.slice(0, -1);
  const base = `Drop final る → stem "${stemS}"`;
  return [
    makeForm('dictionary', surface, reading, ['Base dictionary form (ichidan / Group 2)']),
    makeForm('polite', `${stemS}ます`, `${stemR}ます`, [base, 'Attach ます']),
    makeForm('negative', `${stemS}ない`, `${stemR}ない`, [base, 'Attach ない']),
    makeForm('past', `${stemS}た`, `${stemR}た`, [base, 'Attach た']),
    makeForm('negative_past', `${stemS}なかった`, `${stemR}なかった`, [base, 'Attach ない', 'Replace い → かった']),
    makeForm('polite_negative', `${stemS}ません`, `${stemR}ません`, [base, 'Attach ません']),
    makeForm('polite_past', `${stemS}ました`, `${stemR}ました`, [base, 'Attach ました']),
    makeForm('te', `${stemS}て`, `${stemR}て`, [base, 'Attach て']),
    makeForm('potential', `${stemS}られる`, `${stemR}られる`, [base, 'Attach られる (colloquial ら抜き: れる)']),
    makeForm('passive', `${stemS}られる`, `${stemR}られる`, [base, 'Attach られる']),
    makeForm('causative', `${stemS}させる`, `${stemR}させる`, [base, 'Attach させる']),
    makeForm('causative_passive', `${stemS}させられる`, `${stemR}させられる`, [base, 'Attach させられる']),
    makeForm('conditional_ba', `${stemS}れば`, `${stemR}れば`, [base, 'Attach れば']),
    makeForm('volitional', `${stemS}よう`, `${stemR}よう`, [base, 'Attach よう']),
    makeForm('imperative', `${stemS}ろ`, `${stemR}ろ`, [base, 'Attach ろ (literary: よ)']),
    makeForm('desire_tai', `${stemS}たい`, `${stemR}たい`, [base, 'Attach たい']),
  ];
}

function conjugateGodan(
  surface: string,
  reading: string,
  verbClass: keyof typeof GODAN_TABLE
): ConjugatedForm[] {
  const row = GODAN_TABLE[verbClass];
  const stemS = surface.slice(0, -1);
  const stemR = reading.slice(0, -1);
  const isIku = verbClass === 'godan-iku';
  const teNote = isIku
    ? 'Irregular euphonic exception: 行く conjugates to 行って/行った instead of *行いて/*行いた.'
    : undefined;

  const base = `Godan (${row.dict}) stem "${stemS}"`;
  const causativePassive = `${stemS}${row.a}せられる`;
  const shortNote = row.causativePassiveShort
    ? `Common contracted form: ${stemS}${row.causativePassiveShort}`
    : 'godan-su uses full させられる (rarely contracted).';

  return [
    makeForm('dictionary', surface, reading, [`Base dictionary form (${verbClass} / Group 1)`]),
    makeForm('polite', `${stemS}${row.i}ます`, `${stemR}${row.i}ます`, [base, `Shift ${row.dict} → ${row.i}`, 'Attach ます']),
    makeForm('negative', `${stemS}${row.a}ない`, `${stemR}${row.a}ない`, [base, `Shift ${row.dict} → ${row.a}`, 'Attach ない']),
    makeForm('past', `${stemS}${row.ta}`, `${stemR}${row.ta}`, [base, isIku ? 'Exception: く → った' : `Euphonic change → ${row.ta}`], teNote),
    makeForm('negative_past', `${stemS}${row.a}なかった`, `${stemR}${row.a}なかった`, [base, `Shift ${row.dict} → ${row.a}`, 'Attach なかった']),
    makeForm('polite_negative', `${stemS}${row.i}ません`, `${stemR}${row.i}ません`, [base, `Shift ${row.dict} → ${row.i}`, 'Attach ません']),
    makeForm('polite_past', `${stemS}${row.i}ました`, `${stemR}${row.i}ました`, [base, `Shift ${row.dict} → ${row.i}`, 'Attach ました']),
    makeForm('te', `${stemS}${row.te}`, `${stemR}${row.te}`, [base, isIku ? 'Exception: く → って' : `Euphonic change → ${row.te}`], teNote),
    makeForm('potential', `${stemS}${row.e}る`, `${stemR}${row.e}る`, [base, `Shift ${row.dict} → ${row.e}`, 'Attach る']),
    makeForm('passive', `${stemS}${row.a}れる`, `${stemR}${row.a}れる`, [base, `Shift ${row.dict} → ${row.a}`, 'Attach れる']),
    makeForm('causative', `${stemS}${row.a}せる`, `${stemR}${row.a}せる`, [base, `Shift ${row.dict} → ${row.a}`, 'Attach せる']),
    makeForm('causative_passive', causativePassive, `${stemR}${row.a}せられる`, [base, `Shift ${row.dict} → ${row.a}`, 'Attach せられる'], shortNote),
    makeForm('conditional_ba', `${stemS}${row.e}ば`, `${stemR}${row.e}ば`, [base, `Shift ${row.dict} → ${row.e}`, 'Attach ば']),
    makeForm('volitional', `${stemS}${row.o}う`, `${stemR}${row.o}う`, [base, `Shift ${row.dict} → ${row.o}`, 'Attach う']),
    makeForm('imperative', `${stemS}${row.e}`, `${stemR}${row.e}`, [base, `Shift ${row.dict} → ${row.e}`]),
    makeForm('desire_tai', `${stemS}${row.i}たい`, `${stemR}${row.i}たい`, [base, `Shift ${row.dict} → ${row.i}`, 'Attach たい']),
  ];
}

function conjugateSuru(surface: string, reading: string): ConjugatedForm[] {
  const prefixS = surface.endsWith('する') ? surface.slice(0, -2) : '';
  const prefixR = reading.endsWith('する') ? reading.slice(0, -2) : '';
  const note = 'Irregular verb する (Group 3).';
  return [
    makeForm('dictionary', `${prefixS}する`, `${prefixR}する`, ['Irregular base form する'], note),
    makeForm('polite', `${prefixS}します`, `${prefixR}します`, ['する → し', 'Attach ます'], note),
    makeForm('negative', `${prefixS}しない`, `${prefixR}しない`, ['する → し', 'Attach ない'], note),
    makeForm('past', `${prefixS}した`, `${prefixR}した`, ['する → し', 'Attach た'], note),
    makeForm('negative_past', `${prefixS}しなかった`, `${prefixR}しなかった`, ['する → し', 'Attach なかった'], note),
    makeForm('polite_negative', `${prefixS}しません`, `${prefixR}しません`, ['する → し', 'Attach ません'], note),
    makeForm('polite_past', `${prefixS}しました`, `${prefixR}しました`, ['する → し', 'Attach ました'], note),
    makeForm('te', `${prefixS}して`, `${prefixR}して`, ['する → し', 'Attach て'], note),
    makeForm('potential', `${prefixS}できる`, `${prefixR}できる`, ['Irregular potential replacement: する → できる'], note),
    makeForm('passive', `${prefixS}される`, `${prefixR}される`, ['Irregular passive: する → される'], note),
    makeForm('causative', `${prefixS}させる`, `${prefixR}させる`, ['Irregular causative: する → させる'], note),
    makeForm('causative_passive', `${prefixS}させられる`, `${prefixR}させられる`, ['Irregular causative-passive: する → させられる'], note),
    makeForm('conditional_ba', `${prefixS}すれば`, `${prefixR}すれば`, ['する → すれ', 'Attach ば'], note),
    makeForm('volitional', `${prefixS}しよう`, `${prefixR}しよう`, ['する → し', 'Attach よう'], note),
    makeForm('imperative', `${prefixS}しろ`, `${prefixR}しろ`, ['Irregular imperative: しろ (literary: せよ)'], note),
    makeForm('desire_tai', `${prefixS}したい`, `${prefixR}したい`, ['する → し', 'Attach たい'], note),
  ];
}

function conjugateKuru(surface: string, reading: string): ConjugatedForm[] {
  const usesKanji = surface.endsWith('来る');
  const prefixS = usesKanji ? surface.slice(0, -2) : surface.endsWith('くる') ? surface.slice(0, -2) : '';
  const prefixR = reading.endsWith('くる') ? reading.slice(0, -2) : '';
  const k = (kana: string) => (usesKanji ? `${prefixS}来${kana.slice(1)}` : `${prefixS}${kana}`);
  const r = (kana: string) => `${prefixR}${kana}`;
  const note = 'Irregular verb 来る (Group 3): kanji reading shifts between く, き, and こ.';

  return [
    makeForm('dictionary', k('くる'), r('くる'), ['Irregular base form 来る (くる)'], note),
    makeForm('polite', k('きます'), r('きます'), ['くる → き', 'Attach ます'], note),
    makeForm('negative', k('こない'), r('こない'), ['くる → こ', 'Attach ない'], note),
    makeForm('past', k('きた'), r('きた'), ['くる → き', 'Attach た'], note),
    makeForm('negative_past', k('こなかった'), r('こなかった'), ['くる → こ', 'Attach なかった'], note),
    makeForm('polite_negative', k('きません'), r('きません'), ['くる → き', 'Attach ません'], note),
    makeForm('polite_past', k('きました'), r('きました'), ['くる → き', 'Attach ました'], note),
    makeForm('te', k('きて'), r('きて'), ['くる → き', 'Attach て'], note),
    makeForm('potential', k('こられる'), r('こられる'), ['くる → こ', 'Attach られる (colloquial: これる)'], note),
    makeForm('passive', k('こられる'), r('こられる'), ['くる → こ', 'Attach られる'], note),
    makeForm('causative', k('こさせる'), r('こさせる'), ['くる → こ', 'Attach させる'], note),
    makeForm('causative_passive', k('こさせられる'), r('こさせられる'), ['くる → こ', 'Attach させられる'], note),
    makeForm('conditional_ba', k('くれば'), r('くれば'), ['くる → くれ', 'Attach ば'], note),
    makeForm('volitional', k('こよう'), r('こよう'), ['くる → こ', 'Attach よう'], note),
    makeForm('imperative', k('こい'), r('こい'), ['Irregular imperative: こい'], note),
    makeForm('desire_tai', k('きたい'), r('きたい'), ['くる → き', 'Attach たい'], note),
  ];
}

function conjugateAdjI(surface: string, reading: string): ConjugatedForm[] {
  const isIi = surface === 'いい' || reading === 'いい';
  const isCompoundIi = !isIi && surface.endsWith('いい') && reading.endsWith('いい');
  const stemS = isIi ? 'よ' : isCompoundIi ? `${surface.slice(0, -2)}よ` : surface.slice(0, -1);
  const stemR = isIi ? 'よ' : isCompoundIi ? `${reading.slice(0, -2)}よ` : reading.slice(0, -1);
  const iiNote =
    isIi || isCompoundIi
      ? 'Irregular i-adjective いい: all inflected forms use the classical stem よ- (よい).'
      : undefined;

  return [
    makeForm('dictionary', surface, reading, ['Base dictionary form (i-adjective)'], iiNote),
    makeForm('polite', `${surface}です`, `${reading}です`, ['Attach です'], iiNote),
    makeForm('negative', `${stemS}くない`, `${stemR}くない`, [iiNote ?? `Drop い → "${stemS}"`, 'Attach くない'], iiNote),
    makeForm('past', `${stemS}かった`, `${stemR}かった`, [iiNote ?? `Drop い → "${stemS}"`, 'Attach かった'], iiNote),
    makeForm('negative_past', `${stemS}くなかった`, `${stemR}くなかった`, [iiNote ?? `Drop い → "${stemS}"`, 'Attach くなかった'], iiNote),
    makeForm('polite_negative', `${stemS}くないです`, `${stemR}くないです`, [iiNote ?? `Drop い → "${stemS}"`, 'Attach くないです (formal: くありません)'], iiNote),
    makeForm('polite_past', `${stemS}かったです`, `${stemR}かったです`, [iiNote ?? `Drop い → "${stemS}"`, 'Attach かったです'], iiNote),
    makeForm('te', `${stemS}くて`, `${stemR}くて`, [iiNote ?? `Drop い → "${stemS}"`, 'Attach くて'], iiNote),
    makeForm('potential', `${stemS}くいられる`, `${stemR}くいられる`, ['I-adjectives do not have a true potential inflection'], 'Not applicable for i-adjectives; express via ～ことができる or ～くなる.'),
    makeForm('passive', `${stemS}くされる`, `${stemR}くされる`, ['I-adjectives do not have a true passive inflection'], 'Not applicable for i-adjectives.'),
    makeForm('causative', `${stemS}くさせる`, `${stemR}くさせる`, ['Use adverbial ～く + させる'], 'Periphrastic construction using adverbial く + する.'),
    makeForm('causative_passive', `${stemS}くさせられる`, `${stemR}くさせられる`, ['Use adverbial ～く + させられる'], 'Periphrastic construction using adverbial く + する.'),
    makeForm('conditional_ba', `${stemS}ければ`, `${stemR}ければ`, [iiNote ?? `Drop い → "${stemS}"`, 'Attach ければ'], iiNote),
    makeForm('volitional', `${stemS}かろう`, `${stemR}かろう`, [iiNote ?? `Drop い → "${stemS}"`, 'Attach かろう (literary/suppositional)'], 'Archaic/literary suppositional form; modern speech uses ～だろう.'),
    makeForm('imperative', `${stemS}くあれ`, `${stemR}くあれ`, ['I-adjectives lack a standard everyday imperative'], 'Literary/rare construction; use ～くしてください instead.'),
    makeForm('desire_tai', `${stemS}くなりたい`, `${stemR}くなりたい`, ['Adverbial ～く + なりたい'], 'I-adjectives use ～くなりたい to express desire to become.'),
  ];
}

function conjugateAdjNa(surface: string, reading: string): ConjugatedForm[] {
  const stemS = surface.endsWith('だ') ? surface.slice(0, -1) : surface;
  const stemR = reading.endsWith('だ') ? reading.slice(0, -1) : reading;
  return [
    makeForm('dictionary', `${stemS}だ`, `${stemR}だ`, ['Na-adjective stem + だ']),
    makeForm('polite', `${stemS}です`, `${stemR}です`, ['Na-adjective stem + です']),
    makeForm('negative', `${stemS}じゃない`, `${stemR}じゃない`, ['Na-adjective stem + じゃない (formal: ではない)']),
    makeForm('past', `${stemS}だった`, `${stemR}だった`, ['Na-adjective stem + だった']),
    makeForm('negative_past', `${stemS}じゃなかった`, `${stemR}じゃなかった`, ['Na-adjective stem + じゃなかった (formal: ではなかった)']),
    makeForm('polite_negative', `${stemS}じゃありません`, `${stemR}じゃありません`, ['Na-adjective stem + じゃありません (alt: じゃないです)']),
    makeForm('polite_past', `${stemS}でした`, `${stemR}でした`, ['Na-adjective stem + でした']),
    makeForm('te', `${stemS}で`, `${stemR}で`, ['Na-adjective stem + で']),
    makeForm('potential', `${stemS}でありえる`, `${stemR}でありえる`, ['Na-adjectives do not inflect for potential'], 'Not applicable for na-adjectives; use ～になれる.'),
    makeForm('passive', `${stemS}にされる`, `${stemR}にされる`, ['Na-adjective + にされる'], 'Periphrastic construction with する.'),
    makeForm('causative', `${stemS}にさせる`, `${stemR}にさせる`, ['Na-adjective + にさせる'], 'Periphrastic construction with する.'),
    makeForm('causative_passive', `${stemS}にさせられる`, `${stemR}にさせられる`, ['Na-adjective + にさせられる'], 'Periphrastic construction with する.'),
    makeForm('conditional_ba', `${stemS}なら`, `${stemR}なら`, ['Na-adjective stem + なら (formal: であれば)']),
    makeForm('volitional', `${stemS}だろう`, `${stemR}だろう`, ['Na-adjective stem + だろう (suppositional)']),
    makeForm('imperative', `${stemS}であれ`, `${stemR}であれ`, ['Literary imperative: stem + であれ'], 'Rare/literary; everyday speech uses ～にしてください.'),
    makeForm('desire_tai', `${stemS}になりたい`, `${stemR}になりたい`, ['Na-adjective stem + になりたい']),
  ];
}

function conjugateCopula(surface: string, reading: string): ConjugatedForm[] {
  const isDesu = surface === 'です';
  return [
    makeForm('dictionary', isDesu ? 'です' : 'だ', isDesu ? 'です' : 'だ', ['Copula base form']),
    makeForm('polite', 'です', 'です', ['Polite copula です']),
    makeForm('negative', 'じゃない', 'じゃない', ['Colloquial negative じゃない (formal: ではない)']),
    makeForm('past', 'だった', 'だった', ['Plain past copula だった']),
    makeForm('negative_past', 'じゃなかった', 'じゃなかった', ['Colloquial negative past じゃなかった (formal: ではなかった)']),
    makeForm('polite_negative', 'じゃありません', 'じゃありません', ['Polite negative じゃありません (alt: ではありません)']),
    makeForm('polite_past', 'でした', 'でした', ['Polite past copula でした']),
    makeForm('te', 'で', 'で', ['Conjunctive form で']),
    makeForm('potential', 'でありえる', 'でありえる', ['Copula has no true potential'], 'Not applicable for copula.'),
    makeForm('passive', '—', '—', ['Copula has no passive'], 'Not applicable for copula.'),
    makeForm('causative', '—', '—', ['Copula has no causative'], 'Not applicable for copula.'),
    makeForm('causative_passive', '—', '—', ['Copula has no causative-passive'], 'Not applicable for copula.'),
    makeForm('conditional_ba', 'なら', 'なら', ['Conditional copula なら (formal: であれば)']),
    makeForm('volitional', 'だろう', 'だろう', ['Suppositional copula だろう (polite: でしょう)']),
    makeForm('imperative', 'であれ', 'であれ', ['Literary imperative であれ'], 'Rare/literary.'),
    makeForm('desire_tai', 'でありたい', 'でありたい', ['Copula desire でありたい'], 'Formal/literary construction.'),
  ];
}

/** Generate all 16 conjugated forms for a Japanese verb, adjective, or copula. */
export function conjugate(surface: string, reading: string, verbClass: VerbClass): ConjugatedForm[] {
  const cleanSurface = surface.trim();
  const cleanReading = reading.trim() || cleanSurface;

  if (verbClass === 'ichidan') return conjugateIchidan(cleanSurface, cleanReading);
  if (verbClass === 'suru') return conjugateSuru(cleanSurface, cleanReading);
  if (verbClass === 'kuru') return conjugateKuru(cleanSurface, cleanReading);
  if (verbClass === 'adj-i') return conjugateAdjI(cleanSurface, cleanReading);
  if (verbClass === 'adj-na') return conjugateAdjNa(cleanSurface, cleanReading);
  if (verbClass === 'copula') return conjugateCopula(cleanSurface, cleanReading);
  return conjugateGodan(cleanSurface, cleanReading, verbClass);
}

/** Convenience lookup for a single conjugated form. */
export function conjugateForm(
  surface: string,
  reading: string,
  verbClass: VerbClass,
  form: ConjugationForm
): ConjugatedForm {
  const all = conjugate(surface, reading, verbClass);
  return all.find((item) => item.form === form) ?? all[0];
}

// ---------------------------------------------------------------------------
// Reverse De-inflection Engine (Multi-Step BFS Rule Inverter)
// ---------------------------------------------------------------------------

interface DeinflectRule {
  kanaIn: string;
  kanaOut: string;
  reason: string;
  /** Group tag restricting which rule outputs can chain into this rule. */
  fromTag: 'any' | 'i-adj' | 'v-ichidan' | 'v-godan' | 'v-irreg' | 'verb' | 'na-adj' | 'polite';
  /** Output tag of the rewritten form. */
  toTag: 'dict' | 'i-adj' | 'v-ichidan' | 'v-godan' | 'v-irreg' | 'verb' | 'na-adj' | 'polite';
  weight: number;
  exactOnly?: boolean;
  readingHint?: string;
}

const DEINFLECT_RULES: readonly DeinflectRule[] = [
  // --- Exact irregulars ---
  { kanaIn: '行って', kanaOut: '行く', reason: 'te', fromTag: 'any', toTag: 'dict', weight: 1.0, exactOnly: true, readingHint: 'いく' },
  { kanaIn: '行った', kanaOut: '行く', reason: 'past', fromTag: 'any', toTag: 'dict', weight: 1.0, exactOnly: true, readingHint: 'いく' },
  { kanaIn: 'いって', kanaOut: 'いく', reason: 'te', fromTag: 'any', toTag: 'dict', weight: 0.95, exactOnly: true, readingHint: 'いく' },
  { kanaIn: 'いった', kanaOut: 'いく', reason: 'past', fromTag: 'any', toTag: 'dict', weight: 0.95, exactOnly: true, readingHint: 'いく' },
  { kanaIn: 'よかった', kanaOut: 'いい', reason: 'past', fromTag: 'any', toTag: 'dict', weight: 1.0, exactOnly: true, readingHint: 'いい' },
  { kanaIn: 'よくない', kanaOut: 'いい', reason: 'negative', fromTag: 'any', toTag: 'dict', weight: 1.0, exactOnly: true, readingHint: 'いい' },
  { kanaIn: 'よくなかった', kanaOut: 'いい', reason: 'negative_past', fromTag: 'any', toTag: 'dict', weight: 1.0, exactOnly: true, readingHint: 'いい' },
  { kanaIn: 'よくて', kanaOut: 'いい', reason: 'te', fromTag: 'any', toTag: 'dict', weight: 1.0, exactOnly: true, readingHint: 'いい' },
  { kanaIn: 'よければ', kanaOut: 'いい', reason: 'conditional_ba', fromTag: 'any', toTag: 'dict', weight: 1.0, exactOnly: true, readingHint: 'いい' },
  { kanaIn: '良くない', kanaOut: '良い', reason: 'negative', fromTag: 'any', toTag: 'dict', weight: 1.0, exactOnly: true, readingHint: 'よい' },
  { kanaIn: '良かった', kanaOut: '良い', reason: 'past', fromTag: 'any', toTag: 'dict', weight: 1.0, exactOnly: true, readingHint: 'よい' },
  { kanaIn: '良くなかった', kanaOut: '良い', reason: 'negative_past', fromTag: 'any', toTag: 'dict', weight: 1.0, exactOnly: true, readingHint: 'よい' },

  // --- Irregular verb 来る / くる ---
  { kanaIn: '来ません', kanaOut: '来る', reason: 'polite_negative', fromTag: 'any', toTag: 'dict', weight: 0.98, readingHint: 'くる' },
  { kanaIn: '来ました', kanaOut: '来る', reason: 'polite_past', fromTag: 'any', toTag: 'dict', weight: 0.98, readingHint: 'くる' },
  { kanaIn: '来ませんでした', kanaOut: '来る', reason: 'polite_negative_past', fromTag: 'any', toTag: 'dict', weight: 0.98, readingHint: 'くる' },
  { kanaIn: '来ます', kanaOut: '来る', reason: 'polite', fromTag: 'any', toTag: 'dict', weight: 0.98, readingHint: 'くる' },
  { kanaIn: '来ない', kanaOut: '来る', reason: 'negative', fromTag: 'any', toTag: 'dict', weight: 0.98, readingHint: 'くる' },
  { kanaIn: '来なかった', kanaOut: '来る', reason: 'negative_past', fromTag: 'any', toTag: 'dict', weight: 0.98, readingHint: 'くる' },
  { kanaIn: '来た', kanaOut: '来る', reason: 'past', fromTag: 'any', toTag: 'dict', weight: 0.98, readingHint: 'くる' },
  { kanaIn: '来て', kanaOut: '来る', reason: 'te', fromTag: 'any', toTag: 'dict', weight: 0.98, readingHint: 'くる' },
  { kanaIn: '来られる', kanaOut: '来る', reason: 'potential/passive', fromTag: 'any', toTag: 'dict', weight: 0.95, readingHint: 'くる' },
  { kanaIn: '来られ', kanaOut: '来る', reason: 'potential/passive', fromTag: 'any', toTag: 'v-ichidan', weight: 0.9, readingHint: 'くる' },
  { kanaIn: '来させられる', kanaOut: '来る', reason: 'causative_passive', fromTag: 'any', toTag: 'dict', weight: 0.95, readingHint: 'くる' },
  { kanaIn: '来させる', kanaOut: '来る', reason: 'causative', fromTag: 'any', toTag: 'dict', weight: 0.95, readingHint: 'くる' },
  { kanaIn: '来れば', kanaOut: '来る', reason: 'conditional_ba', fromTag: 'any', toTag: 'dict', weight: 0.95, readingHint: 'くる' },
  { kanaIn: '来よう', kanaOut: '来る', reason: 'volitional', fromTag: 'any', toTag: 'dict', weight: 0.95, readingHint: 'くる' },
  { kanaIn: '来い', kanaOut: '来る', reason: 'imperative', fromTag: 'any', toTag: 'dict', weight: 0.95, readingHint: 'くる' },
  { kanaIn: '来たい', kanaOut: '来る', reason: 'desire_tai', fromTag: 'any', toTag: 'dict', weight: 0.95, readingHint: 'くる' },
  { kanaIn: 'こない', kanaOut: 'くる', reason: 'negative', fromTag: 'any', toTag: 'dict', weight: 0.9 },
  { kanaIn: 'こなかった', kanaOut: 'くる', reason: 'negative_past', fromTag: 'any', toTag: 'dict', weight: 0.9 },
  { kanaIn: 'こられ', kanaOut: 'くる', reason: 'potential/passive', fromTag: 'any', toTag: 'v-ichidan', weight: 0.85 },
  { kanaIn: 'きて', kanaOut: 'くる', reason: 'te', fromTag: 'any', toTag: 'dict', weight: 0.85 },
  { kanaIn: 'きた', kanaOut: 'くる', reason: 'past', fromTag: 'any', toTag: 'dict', weight: 0.85 },

  // --- Irregular verb する (and noun+する compounds) ---
  { kanaIn: 'しませんでした', kanaOut: 'する', reason: 'polite_negative_past', fromTag: 'any', toTag: 'dict', weight: 0.98 },
  { kanaIn: 'しません', kanaOut: 'する', reason: 'polite_negative', fromTag: 'any', toTag: 'dict', weight: 0.98 },
  { kanaIn: 'しました', kanaOut: 'する', reason: 'polite_past', fromTag: 'any', toTag: 'dict', weight: 0.98 },
  { kanaIn: 'します', kanaOut: 'する', reason: 'polite', fromTag: 'any', toTag: 'dict', weight: 0.98 },
  { kanaIn: 'しなかった', kanaOut: 'する', reason: 'negative_past', fromTag: 'any', toTag: 'dict', weight: 0.96 },
  { kanaIn: 'しない', kanaOut: 'する', reason: 'negative', fromTag: 'any', toTag: 'dict', weight: 0.96 },
  { kanaIn: 'した', kanaOut: 'する', reason: 'past', fromTag: 'any', toTag: 'dict', weight: 0.9 },
  { kanaIn: 'して', kanaOut: 'する', reason: 'te', fromTag: 'any', toTag: 'dict', weight: 0.9 },
  { kanaIn: 'させられ', kanaOut: 'する', reason: 'causative_passive', fromTag: 'any', toTag: 'v-ichidan', weight: 0.88 },
  { kanaIn: 'させられる', kanaOut: 'する', reason: 'causative_passive', fromTag: 'any', toTag: 'dict', weight: 0.92 },
  { kanaIn: 'される', kanaOut: 'する', reason: 'passive', fromTag: 'any', toTag: 'dict', weight: 0.85 },
  { kanaIn: 'させる', kanaOut: 'する', reason: 'causative', fromTag: 'any', toTag: 'dict', weight: 0.85 },
  { kanaIn: 'すれば', kanaOut: 'する', reason: 'conditional_ba', fromTag: 'any', toTag: 'dict', weight: 0.95 },
  { kanaIn: 'しよう', kanaOut: 'する', reason: 'volitional', fromTag: 'any', toTag: 'dict', weight: 0.95 },
  { kanaIn: 'しろ', kanaOut: 'する', reason: 'imperative', fromTag: 'any', toTag: 'dict', weight: 0.95 },
  { kanaIn: 'せよ', kanaOut: 'する', reason: 'imperative', fromTag: 'any', toTag: 'dict', weight: 0.95 },
  { kanaIn: 'したい', kanaOut: 'する', reason: 'desire_tai', fromTag: 'any', toTag: 'dict', weight: 0.95 },

  // --- Progressive 〜ている / 〜ていた / 〜ていない ---
  { kanaIn: 'ています', kanaOut: 'て', reason: 'progressive_polite', fromTag: 'any', toTag: 'v-ichidan', weight: 0.9 },
  { kanaIn: 'ていた', kanaOut: 'て', reason: 'progressive_past', fromTag: 'any', toTag: 'v-ichidan', weight: 0.9 },
  { kanaIn: 'ている', kanaOut: 'て', reason: 'progressive', fromTag: 'any', toTag: 'v-ichidan', weight: 0.9 },
  { kanaIn: 'ていない', kanaOut: 'て', reason: 'progressive_negative', fromTag: 'any', toTag: 'v-ichidan', weight: 0.9 },
  { kanaIn: 'でいる', kanaOut: 'で', reason: 'progressive', fromTag: 'any', toTag: 'v-ichidan', weight: 0.9 },
  { kanaIn: 'でいた', kanaOut: 'で', reason: 'progressive_past', fromTag: 'any', toTag: 'v-ichidan', weight: 0.9 },
  { kanaIn: 'でいます', kanaOut: 'で', reason: 'progressive_polite', fromTag: 'any', toTag: 'v-ichidan', weight: 0.9 },

  // --- Na-adjective / copula suffixes ---
  { kanaIn: 'じゃなかった', kanaOut: '', reason: 'negative_past', fromTag: 'any', toTag: 'dict', weight: 0.85 },
  { kanaIn: 'ではなかった', kanaOut: '', reason: 'negative_past', fromTag: 'any', toTag: 'dict', weight: 0.85 },
  { kanaIn: 'じゃない', kanaOut: '', reason: 'negative', fromTag: 'any', toTag: 'dict', weight: 0.8 },
  { kanaIn: 'ではない', kanaOut: '', reason: 'negative', fromTag: 'any', toTag: 'dict', weight: 0.8 },
  { kanaIn: 'じゃありません', kanaOut: '', reason: 'polite_negative', fromTag: 'any', toTag: 'dict', weight: 0.85 },
  { kanaIn: 'ではありません', kanaOut: '', reason: 'polite_negative', fromTag: 'any', toTag: 'dict', weight: 0.85 },
  { kanaIn: 'でした', kanaOut: '', reason: 'polite_past', fromTag: 'any', toTag: 'dict', weight: 0.8 },
  { kanaIn: 'だった', kanaOut: '', reason: 'past', fromTag: 'any', toTag: 'dict', weight: 0.8 },
  { kanaIn: 'です', kanaOut: '', reason: 'polite', fromTag: 'any', toTag: 'dict', weight: 0.72 },

  // --- I-adjective / たい / ない chaining rules (stepwise: e.g. 食べたくなかった → 食べたくない → 食べたい → 食べる) ---
  { kanaIn: 'なかった', kanaOut: 'ない', reason: 'past', fromTag: 'any', toTag: 'i-adj', weight: 0.94 },
  { kanaIn: 'かった', kanaOut: 'い', reason: 'past', fromTag: 'any', toTag: 'i-adj', weight: 0.9 },
  { kanaIn: 'くなかった', kanaOut: 'い', reason: 'negative_past', fromTag: 'any', toTag: 'i-adj', weight: 0.92 },
  { kanaIn: 'くない', kanaOut: 'い', reason: 'negative', fromTag: 'any', toTag: 'i-adj', weight: 0.92 },
  { kanaIn: 'くて', kanaOut: 'い', reason: 'te', fromTag: 'any', toTag: 'i-adj', weight: 0.88 },
  { kanaIn: 'ければ', kanaOut: 'い', reason: 'conditional_ba', fromTag: 'any', toTag: 'i-adj', weight: 0.9 },

  // --- Desire たい (outputs ichidan stem + る, or godan stem!) ---
  { kanaIn: 'たい', kanaOut: 'る', reason: 'desire_tai', fromTag: 'i-adj', toTag: 'dict', weight: 0.92 },
  { kanaIn: 'いたい', kanaOut: 'う', reason: 'desire_tai', fromTag: 'i-adj', toTag: 'dict', weight: 0.88 },
  { kanaIn: 'きたい', kanaOut: 'く', reason: 'desire_tai', fromTag: 'i-adj', toTag: 'dict', weight: 0.88 },
  { kanaIn: 'ぎたい', kanaOut: 'ぐ', reason: 'desire_tai', fromTag: 'i-adj', toTag: 'dict', weight: 0.88 },
  { kanaIn: 'したい', kanaOut: 'す', reason: 'desire_tai', fromTag: 'i-adj', toTag: 'dict', weight: 0.88 },
  { kanaIn: 'ちたい', kanaOut: 'つ', reason: 'desire_tai', fromTag: 'i-adj', toTag: 'dict', weight: 0.88 },
  { kanaIn: 'にたい', kanaOut: 'ぬ', reason: 'desire_tai', fromTag: 'i-adj', toTag: 'dict', weight: 0.85 },
  { kanaIn: 'びたい', kanaOut: 'ぶ', reason: 'desire_tai', fromTag: 'i-adj', toTag: 'dict', weight: 0.88 },
  { kanaIn: 'みたい', kanaOut: 'む', reason: 'desire_tai', fromTag: 'i-adj', toTag: 'dict', weight: 0.88 },
  { kanaIn: 'りたい', kanaOut: 'る', reason: 'desire_tai', fromTag: 'i-adj', toTag: 'dict', weight: 0.88 },

  // --- Stepwise negative ない (allows chaining from 食べたくない → 食べたい → 食べる, or 読めなかった → 読めない → 読める → 読む) ---
  { kanaIn: 'ない', kanaOut: 'る', reason: 'negative', fromTag: 'any', toTag: 'v-ichidan', weight: 0.88 },
  { kanaIn: 'わない', kanaOut: 'う', reason: 'negative', fromTag: 'any', toTag: 'dict', weight: 0.92 },
  { kanaIn: 'かない', kanaOut: 'く', reason: 'negative', fromTag: 'any', toTag: 'dict', weight: 0.92 },
  { kanaIn: 'がない', kanaOut: 'ぐ', reason: 'negative', fromTag: 'any', toTag: 'dict', weight: 0.92 },
  { kanaIn: 'さない', kanaOut: 'す', reason: 'negative', fromTag: 'any', toTag: 'dict', weight: 0.92 },
  { kanaIn: 'たない', kanaOut: 'つ', reason: 'negative', fromTag: 'any', toTag: 'dict', weight: 0.92 },
  { kanaIn: 'なない', kanaOut: 'ぬ', reason: 'negative', fromTag: 'any', toTag: 'dict', weight: 0.9 },
  { kanaIn: 'ばない', kanaOut: 'ぶ', reason: 'negative', fromTag: 'any', toTag: 'dict', weight: 0.92 },
  { kanaIn: 'まない', kanaOut: 'む', reason: 'negative', fromTag: 'any', toTag: 'dict', weight: 0.92 },
  { kanaIn: 'らない', kanaOut: 'る', reason: 'negative', fromTag: 'any', toTag: 'dict', weight: 0.92 },

  // --- Polite forms ---
  { kanaIn: 'ませんでした', kanaOut: 'る', reason: 'polite_negative_past', fromTag: 'any', toTag: 'dict', weight: 0.9 },
  { kanaIn: 'ません', kanaOut: 'る', reason: 'polite_negative', fromTag: 'any', toTag: 'dict', weight: 0.9 },
  { kanaIn: 'ました', kanaOut: 'る', reason: 'polite_past', fromTag: 'any', toTag: 'dict', weight: 0.9 },
  { kanaIn: 'ます', kanaOut: 'る', reason: 'polite', fromTag: 'any', toTag: 'dict', weight: 0.88 },
  { kanaIn: 'います', kanaOut: 'う', reason: 'polite', fromTag: 'any', toTag: 'dict', weight: 0.88 },
  { kanaIn: 'きます', kanaOut: 'く', reason: 'polite', fromTag: 'any', toTag: 'dict', weight: 0.88 },
  { kanaIn: 'ぎます', kanaOut: 'ぐ', reason: 'polite', fromTag: 'any', toTag: 'dict', weight: 0.88 },
  { kanaIn: 'します', kanaOut: 'す', reason: 'polite', fromTag: 'any', toTag: 'dict', weight: 0.88 },
  { kanaIn: 'ちます', kanaOut: 'つ', reason: 'polite', fromTag: 'any', toTag: 'dict', weight: 0.88 },
  { kanaIn: 'にます', kanaOut: 'ぬ', reason: 'polite', fromTag: 'any', toTag: 'dict', weight: 0.85 },
  { kanaIn: 'びます', kanaOut: 'ぶ', reason: 'polite', fromTag: 'any', toTag: 'dict', weight: 0.88 },
  { kanaIn: 'みます', kanaOut: 'む', reason: 'polite', fromTag: 'any', toTag: 'dict', weight: 0.88 },
  { kanaIn: 'ります', kanaOut: 'る', reason: 'polite', fromTag: 'any', toTag: 'dict', weight: 0.88 },

  // --- Past (た/だ) & Te (て/で) ---
  { kanaIn: 'た', kanaOut: 'る', reason: 'past', fromTag: 'any', toTag: 'v-ichidan', weight: 0.86 },
  { kanaIn: 'て', kanaOut: 'る', reason: 'te', fromTag: 'any', toTag: 'v-ichidan', weight: 0.86 },
  { kanaIn: 'った', kanaOut: 'る', reason: 'past', fromTag: 'any', toTag: 'dict', weight: 0.85 },
  { kanaIn: 'った', kanaOut: 'う', reason: 'past', fromTag: 'any', toTag: 'dict', weight: 0.83 },
  { kanaIn: 'った', kanaOut: 'つ', reason: 'past', fromTag: 'any', toTag: 'dict', weight: 0.82 },
  { kanaIn: 'って', kanaOut: 'る', reason: 'te', fromTag: 'any', toTag: 'dict', weight: 0.85 },
  { kanaIn: 'って', kanaOut: 'う', reason: 'te', fromTag: 'any', toTag: 'dict', weight: 0.83 },
  { kanaIn: 'って', kanaOut: 'つ', reason: 'te', fromTag: 'any', toTag: 'dict', weight: 0.82 },
  { kanaIn: 'いた', kanaOut: 'く', reason: 'past', fromTag: 'any', toTag: 'dict', weight: 0.88 },
  { kanaIn: 'いて', kanaOut: 'く', reason: 'te', fromTag: 'any', toTag: 'dict', weight: 0.88 },
  { kanaIn: 'いだ', kanaOut: 'ぐ', reason: 'past', fromTag: 'any', toTag: 'dict', weight: 0.88 },
  { kanaIn: 'いで', kanaOut: 'ぐ', reason: 'te', fromTag: 'any', toTag: 'dict', weight: 0.88 },
  { kanaIn: 'した', kanaOut: 'す', reason: 'past', fromTag: 'any', toTag: 'dict', weight: 0.88 },
  { kanaIn: 'して', kanaOut: 'す', reason: 'te', fromTag: 'any', toTag: 'dict', weight: 0.88 },
  { kanaIn: 'んだ', kanaOut: 'む', reason: 'past', fromTag: 'any', toTag: 'dict', weight: 0.85 },
  { kanaIn: 'んだ', kanaOut: 'ぶ', reason: 'past', fromTag: 'any', toTag: 'dict', weight: 0.84 },
  { kanaIn: 'んだ', kanaOut: 'ぬ', reason: 'past', fromTag: 'any', toTag: 'dict', weight: 0.8 },
  { kanaIn: 'んで', kanaOut: 'む', reason: 'te', fromTag: 'any', toTag: 'dict', weight: 0.85 },
  { kanaIn: 'んで', kanaOut: 'ぶ', reason: 'te', fromTag: 'any', toTag: 'dict', weight: 0.84 },
  { kanaIn: 'んで', kanaOut: 'ぬ', reason: 'te', fromTag: 'any', toTag: 'dict', weight: 0.8 },

  // --- Causative-Passive (full & contracted godan forms) ---
  { kanaIn: 'させられる', kanaOut: 'る', reason: 'causative_passive', fromTag: 'any', toTag: 'dict', weight: 0.94 },
  { kanaIn: 'わされる', kanaOut: 'う', reason: 'causative_passive', fromTag: 'any', toTag: 'dict', weight: 0.94 },
  { kanaIn: 'かされる', kanaOut: 'く', reason: 'causative_passive', fromTag: 'any', toTag: 'dict', weight: 0.94 },
  { kanaIn: 'がされる', kanaOut: 'ぐ', reason: 'causative_passive', fromTag: 'any', toTag: 'dict', weight: 0.94 },
  { kanaIn: 'たされる', kanaOut: 'つ', reason: 'causative_passive', fromTag: 'any', toTag: 'dict', weight: 0.94 },
  { kanaIn: 'なされる', kanaOut: 'ぬ', reason: 'causative_passive', fromTag: 'any', toTag: 'dict', weight: 0.92 },
  { kanaIn: 'ばされる', kanaOut: 'ぶ', reason: 'causative_passive', fromTag: 'any', toTag: 'dict', weight: 0.94 },
  { kanaIn: 'まされる', kanaOut: 'む', reason: 'causative_passive', fromTag: 'any', toTag: 'dict', weight: 0.94 },
  { kanaIn: 'らされる', kanaOut: 'る', reason: 'causative_passive', fromTag: 'any', toTag: 'dict', weight: 0.94 },
  { kanaIn: 'わせられる', kanaOut: 'う', reason: 'causative_passive', fromTag: 'any', toTag: 'dict', weight: 0.94 },
  { kanaIn: 'かせられる', kanaOut: 'く', reason: 'causative_passive', fromTag: 'any', toTag: 'dict', weight: 0.94 },
  { kanaIn: 'がせられる', kanaOut: 'ぐ', reason: 'causative_passive', fromTag: 'any', toTag: 'dict', weight: 0.94 },
  { kanaIn: 'させられる', kanaOut: 'す', reason: 'causative_passive', fromTag: 'any', toTag: 'dict', weight: 0.91 },
  { kanaIn: 'たせられる', kanaOut: 'つ', reason: 'causative_passive', fromTag: 'any', toTag: 'dict', weight: 0.94 },
  { kanaIn: 'なせられる', kanaOut: 'ぬ', reason: 'causative_passive', fromTag: 'any', toTag: 'dict', weight: 0.92 },
  { kanaIn: 'ばせられる', kanaOut: 'ぶ', reason: 'causative_passive', fromTag: 'any', toTag: 'dict', weight: 0.94 },
  { kanaIn: 'ませられる', kanaOut: 'む', reason: 'causative_passive', fromTag: 'any', toTag: 'dict', weight: 0.94 },
  { kanaIn: 'らせられる', kanaOut: 'る', reason: 'causative_passive', fromTag: 'any', toTag: 'dict', weight: 0.94 },

  // --- Passive / Ichidan Potential (られる / れる) ---
  { kanaIn: 'られる', kanaOut: 'る', reason: 'passive/potential', fromTag: 'v-ichidan', toTag: 'dict', weight: 0.91 },
  { kanaIn: 'われる', kanaOut: 'う', reason: 'passive', fromTag: 'v-ichidan', toTag: 'dict', weight: 0.9 },
  { kanaIn: 'かれる', kanaOut: 'く', reason: 'passive', fromTag: 'v-ichidan', toTag: 'dict', weight: 0.9 },
  { kanaIn: 'がれる', kanaOut: 'ぐ', reason: 'passive', fromTag: 'v-ichidan', toTag: 'dict', weight: 0.9 },
  { kanaIn: 'される', kanaOut: 'す', reason: 'passive', fromTag: 'v-ichidan', toTag: 'dict', weight: 0.89 },
  { kanaIn: 'たれる', kanaOut: 'つ', reason: 'passive', fromTag: 'v-ichidan', toTag: 'dict', weight: 0.9 },
  { kanaIn: 'なれる', kanaOut: 'ぬ', reason: 'passive', fromTag: 'v-ichidan', toTag: 'dict', weight: 0.87 },
  { kanaIn: 'ばれる', kanaOut: 'ぶ', reason: 'passive', fromTag: 'v-ichidan', toTag: 'dict', weight: 0.9 },
  { kanaIn: 'まれる', kanaOut: 'む', reason: 'passive', fromTag: 'v-ichidan', toTag: 'dict', weight: 0.9 },
  { kanaIn: 'られる', kanaOut: 'る', reason: 'passive', fromTag: 'v-ichidan', toTag: 'dict', weight: 0.9 },

  // --- Causative (させる / せる) ---
  { kanaIn: 'させる', kanaOut: 'る', reason: 'causative', fromTag: 'v-ichidan', toTag: 'dict', weight: 0.91 },
  { kanaIn: 'わせる', kanaOut: 'う', reason: 'causative', fromTag: 'v-ichidan', toTag: 'dict', weight: 0.9 },
  { kanaIn: 'かせる', kanaOut: 'く', reason: 'causative', fromTag: 'v-ichidan', toTag: 'dict', weight: 0.9 },
  { kanaIn: 'がせる', kanaOut: 'ぐ', reason: 'causative', fromTag: 'v-ichidan', toTag: 'dict', weight: 0.9 },
  { kanaIn: 'させる', kanaOut: 'す', reason: 'causative', fromTag: 'v-ichidan', toTag: 'dict', weight: 0.88 },
  { kanaIn: 'たせる', kanaOut: 'つ', reason: 'causative', fromTag: 'v-ichidan', toTag: 'dict', weight: 0.9 },
  { kanaIn: 'なせる', kanaOut: 'ぬ', reason: 'causative', fromTag: 'v-ichidan', toTag: 'dict', weight: 0.87 },
  { kanaIn: 'ばせる', kanaOut: 'ぶ', reason: 'causative', fromTag: 'v-ichidan', toTag: 'dict', weight: 0.9 },
  { kanaIn: 'ませる', kanaOut: 'む', reason: 'causative', fromTag: 'v-ichidan', toTag: 'dict', weight: 0.9 },
  { kanaIn: 'らせる', kanaOut: 'る', reason: 'causative', fromTag: 'v-ichidan', toTag: 'dict', weight: 0.9 },

  // --- Godan Potential (える → う, ける → く, める → む, etc.) ---
  { kanaIn: 'える', kanaOut: 'う', reason: 'potential', fromTag: 'v-ichidan', toTag: 'dict', weight: 0.88 },
  { kanaIn: 'ける', kanaOut: 'く', reason: 'potential', fromTag: 'v-ichidan', toTag: 'dict', weight: 0.88 },
  { kanaIn: 'げる', kanaOut: 'ぐ', reason: 'potential', fromTag: 'v-ichidan', toTag: 'dict', weight: 0.88 },
  { kanaIn: 'せる', kanaOut: 'す', reason: 'potential', fromTag: 'v-ichidan', toTag: 'dict', weight: 0.86 },
  { kanaIn: 'てる', kanaOut: 'つ', reason: 'potential', fromTag: 'v-ichidan', toTag: 'dict', weight: 0.88 },
  { kanaIn: 'ねる', kanaOut: 'ぬ', reason: 'potential', fromTag: 'v-ichidan', toTag: 'dict', weight: 0.84 },
  { kanaIn: 'べる', kanaOut: 'ぶ', reason: 'potential', fromTag: 'v-ichidan', toTag: 'dict', weight: 0.88 },
  { kanaIn: 'める', kanaOut: 'む', reason: 'potential', fromTag: 'v-ichidan', toTag: 'dict', weight: 0.89 },
  { kanaIn: 'れる', kanaOut: 'る', reason: 'potential', fromTag: 'v-ichidan', toTag: 'dict', weight: 0.88 },

  // --- Conditional ば ---
  { kanaIn: 'れば', kanaOut: 'る', reason: 'conditional_ba', fromTag: 'any', toTag: 'dict', weight: 0.88 },
  { kanaIn: 'えば', kanaOut: 'う', reason: 'conditional_ba', fromTag: 'any', toTag: 'dict', weight: 0.86 },
  { kanaIn: 'けば', kanaOut: 'く', reason: 'conditional_ba', fromTag: 'any', toTag: 'dict', weight: 0.86 },
  { kanaIn: 'げば', kanaOut: 'ぐ', reason: 'conditional_ba', fromTag: 'any', toTag: 'dict', weight: 0.86 },
  { kanaIn: 'せば', kanaOut: 'す', reason: 'conditional_ba', fromTag: 'any', toTag: 'dict', weight: 0.86 },
  { kanaIn: 'てば', kanaOut: 'つ', reason: 'conditional_ba', fromTag: 'any', toTag: 'dict', weight: 0.86 },
  { kanaIn: 'ねば', kanaOut: 'ぬ', reason: 'conditional_ba', fromTag: 'any', toTag: 'dict', weight: 0.84 },
  { kanaIn: 'べば', kanaOut: 'ぶ', reason: 'conditional_ba', fromTag: 'any', toTag: 'dict', weight: 0.86 },
  { kanaIn: 'めば', kanaOut: 'む', reason: 'conditional_ba', fromTag: 'any', toTag: 'dict', weight: 0.86 },

  // --- Volitional (よう / おう) ---
  { kanaIn: 'よう', kanaOut: 'る', reason: 'volitional', fromTag: 'any', toTag: 'dict', weight: 0.88 },
  { kanaIn: 'おう', kanaOut: 'う', reason: 'volitional', fromTag: 'any', toTag: 'dict', weight: 0.84 },
  { kanaIn: 'こう', kanaOut: 'く', reason: 'volitional', fromTag: 'any', toTag: 'dict', weight: 0.84 },
  { kanaIn: 'ごう', kanaOut: 'ぐ', reason: 'volitional', fromTag: 'any', toTag: 'dict', weight: 0.84 },
  { kanaIn: 'そう', kanaOut: 'す', reason: 'volitional', fromTag: 'any', toTag: 'dict', weight: 0.84 },
  { kanaIn: 'とう', kanaOut: 'つ', reason: 'volitional', fromTag: 'any', toTag: 'dict', weight: 0.84 },
  { kanaIn: 'のう', kanaOut: 'ぬ', reason: 'volitional', fromTag: 'any', toTag: 'dict', weight: 0.82 },
  { kanaIn: 'ぼう', kanaOut: 'ぶ', reason: 'volitional', fromTag: 'any', toTag: 'dict', weight: 0.84 },
  { kanaIn: 'もう', kanaOut: 'む', reason: 'volitional', fromTag: 'any', toTag: 'dict', weight: 0.84 },
  { kanaIn: 'ろう', kanaOut: 'る', reason: 'volitional', fromTag: 'any', toTag: 'dict', weight: 0.84 },

  // --- Imperative ---
  { kanaIn: 'ろ', kanaOut: 'る', reason: 'imperative', fromTag: 'any', toTag: 'dict', weight: 0.8 },
];

const KNOWN_LEMMA_BOOST = new Set([
  '行く', '来る', 'する', 'いい', '良い', '食べる', '飲む', '読む', '書く',
  '話す', '見る', '聞く', '買う', '待つ', '死ぬ', '遊ぶ', '泳ぐ', '帰る',
  '走る', '起きる', '寝る', '勉強する', 'いる', 'ある', 'なる', '思う',
]);

interface QueueNode {
  term: string;
  tag: 'any' | 'i-adj' | 'v-ichidan' | 'v-godan' | 'v-irreg' | 'verb' | 'na-adj' | 'polite';
  chain: string[];
  score: number;
  readingHint?: string;
}

/**
 * Reverse-inflect a Japanese surface form into ranked dictionary lemma candidates.
 * Uses breadth-first multi-step rule inversion (max depth 5).
 */
export function deinflect(surface: string): DeinflectionCandidate[] {
  const input = surface.trim().normalize('NFC');
  if (!input) return [];

  const queue: QueueNode[] = [{ term: input, tag: 'any', chain: [], score: 1 }];
  const bestByKey = new Map<string, DeinflectionCandidate>();
  const visitedStates = new Set<string>([`${input}|any|0`]);
  const MAX_DEPTH = 5;
  const MAX_RESULTS = 24;
  const MAX_VISITED = 240;

  // Always include identity candidate at low baseline confidence.
  bestByKey.set(input, {
    lemma: input,
    chain: [],
    confidence: 0.5,
  });

  while (queue.length > 0 && visitedStates.size < MAX_VISITED) {
    const node = queue.shift()!;
    if (node.chain.length >= MAX_DEPTH) continue;

    for (const rule of DEINFLECT_RULES) {
      if (rule.exactOnly && node.term !== rule.kanaIn) continue;
      if (!node.term.endsWith(rule.kanaIn)) continue;
      if (rule.fromTag !== 'any' && node.tag !== 'any' && rule.fromTag !== node.tag) {
        continue;
      }

      const stem = node.term.slice(0, node.term.length - rule.kanaIn.length);
      // Avoid nonsense godan/ichidan rewrites over sokuon stems (e.g. なかった → なかっる).
      if ((rule.kanaIn === 'た' || rule.kanaIn === 'て') && stem.endsWith('っ')) continue;
      if ((rule.kanaIn === 'った' || rule.kanaIn === 'って') && stem.endsWith('か')) continue;
      const nextTerm = stem + rule.kanaOut;
      if (!nextTerm || nextTerm === node.term) continue;

      // Avoid stripping down to a single bare suffix consonant/vowel unless exact rule matched.
      if (!rule.exactOnly && stem.length === 0 && rule.kanaOut.length === 0) continue;
      // Avoid generating empty-stem godan rules like "る" from "た"
      if (stem.length === 0 && !['する', '来る', 'くる', '行く', 'いく', 'いい', '良い'].includes(nextTerm)) {
        continue;
      }

      const nextChain = [rule.reason, ...node.chain];
      let nextScore = node.score * rule.weight;

      // Boost well-known irregular/core lemmas.
      if (KNOWN_LEMMA_BOOST.has(nextTerm)) {
        nextScore = Math.min(1.0, nextScore * 1.15);
      }

      // Mild penalty for deeply chained speculative expansions.
      if (nextChain.length >= 4) {
        nextScore *= 0.9;
      }

      const nextTag: QueueNode['tag'] =
        rule.toTag === 'dict' ? 'any' : rule.toTag;

      const candidate: DeinflectionCandidate = {
        lemma: nextTerm,
        chain: nextChain,
        ...(rule.readingHint ? { readingHint: rule.readingHint } : node.readingHint ? { readingHint: node.readingHint } : {}),
        confidence: Math.round(Math.min(1, nextScore) * 1000) / 1000,
      };

      const existing = bestByKey.get(nextTerm);
      if (
        !existing ||
        existing.chain.length === 0 ||
        candidate.confidence > existing.confidence ||
        (candidate.confidence === existing.confidence && candidate.chain.length < existing.chain.length)
      ) {
        bestByKey.set(nextTerm, candidate);
      }

      const stateKey = `${nextTerm}|${nextTag}|${nextChain.length}`;
      if (!visitedStates.has(stateKey) && nextChain.length < MAX_DEPTH) {
        visitedStates.add(stateKey);
        queue.push({
          term: nextTerm,
          tag: nextTag,
          chain: nextChain,
          score: nextScore,
          readingHint: candidate.readingHint,
        });
      }
    }
  }

  return Array.from(bestByKey.values())
    .sort((a, b) => {
      // Push non-trivial deinflections ahead of identity when confidence is strong.
      const aId = a.chain.length === 0 ? 1 : 0;
      const bId = b.chain.length === 0 ? 1 : 0;
      if (aId !== bId && Math.max(a.confidence, b.confidence) >= 0.65) {
        return aId - bId;
      }
      return b.confidence - a.confidence || a.chain.length - b.chain.length;
    })
    .slice(0, MAX_RESULTS);
}
