/**
 * 18 Original Graded Reading Passages
 * Distribution: N5 (4), N4 (4), N3 (4), N2 (3), N1 (3)
 *
 * 100% original authored Japanese prose — zero copyrighted excerpts, lyrics,
 * or textbook texts. Every passage uses `{漢字|かんじ}` inline ruby markup,
 * includes sentence-by-sentence breakdown, vocabulary/grammar references,
 * English translation, 3 comprehension questions with explanations, and
 * `validationStatus: "draft_original"`.
 */

import type {
  JlptLevel,
  ReadingTextType,
  ValidationStatus,
} from "../../src/lib/jp/db/types";

export interface ReadingSentence {
  index: number;
  japanese: string;
  furigana: string;
  english: string;
  grammarNote?: string;
}

export interface ReadingQuestion {
  id: string;
  prompt: string;
  options: Array<{ key: string; label: string; isCorrect: boolean }>;
  explanation: string;
}

export interface ReadingPassageEntry {
  id: string;
  slug: string;
  title: string;
  titleFurigana: string;
  jlptLevel: JlptLevel;
  unitId: string;
  textType: ReadingTextType;
  difficultyScore: number;
  estimatedMinutes: number;
  bodyPlain: string;
  bodyFurigana: string;
  sentences: ReadingSentence[];
  translationEn: string;
  vocabularyRefs: Array<{ word: string; reading: string; meaning: string }>;
  grammarRefs: string[];
  questions: ReadingQuestion[];
  validationStatus: ValidationStatus;
}

export const READING_PASSAGES: ReadingPassageEntry[] = [
  // =========================================================================
  // N5 (4 passages)
  // =========================================================================
  {
    id: "read_n5_01",
    slug: "n5-morning-routine",
    title: "わたしの朝",
    titleFurigana: "わたしの{朝|あさ}",
    jlptLevel: "N5",
    unitId: "n5_u05",
    textType: "diary",
    difficultyScore: 1.0,
    estimatedMinutes: 3,
    bodyPlain:
      "わたしは毎日六時半に起きます。まず水を飲みます。それからパンと卵を食べます。七時十五分に家を出て、駅まで歩きます。電車の中で短い本を読みます。会社は八時半に始まります。",
    bodyFurigana:
      "わたしは{毎日|まいにち}{六時半|ろくじはん}に{起|お}きます。まず{水|みず}を{飲|の}みます。それからパンと{卵|たまご}を{食|た}べます。{七時十五分|しちじじゅうごふん}に{家|いえ}を{出|で}て、{駅|えき}まで{歩|ある}きます。{電車|でんしゃ}の{中|なか}で{短|みじか}い{本|ほん}を{読|よ}みます。{会社|かいしゃ}は{八時半|はちじはん}に{始|はじ}まります。",
    sentences: [
      { index: 1, japanese: "わたしは毎日六時半に起きます。", furigana: "わたしは{毎日|まいにち}{六時半|ろくじはん}に{起|お}きます。", english: "I wake up at 6:30 every day.", grammarNote: "Specific clock time takes に." },
      { index: 2, japanese: "まず水を飲みます。", furigana: "まず{水|みず}を{飲|の}みます。", english: "First, I drink water." },
      { index: 3, japanese: "それからパンと卵を食べます。", furigana: "それからパンと{卵|たまご}を{食|た}べます。", english: "After that, I eat bread and an egg." },
      { index: 4, japanese: "七時十五分に家を出て、駅まで歩きます。", furigana: "{七時十五分|しちじじゅうごふん}に{家|いえ}を{出|で}て、{駅|えき}まで{歩|ある}きます。", english: "I leave home at 7:15 and walk to the station.", grammarNote: "て-form links two sequential actions." },
      { index: 5, japanese: "電車の中で短い本を読みます。", furigana: "{電車|でんしゃ}の{中|なか}で{短|みじか}い{本|ほん}を{読|よ}みます。", english: "On the train, I read a short book.", grammarNote: "Location of action takes で." },
      { index: 6, japanese: "会社は八時半に始まります。", furigana: "{会社|かいしゃ}は{八時半|はちじはん}に{始|はじ}まります。", english: "Work starts at 8:30." },
    ],
    translationEn:
      "I wake up at 6:30 every day. First, I drink water. After that, I eat bread and an egg. I leave home at 7:15 and walk to the station. On the train, I read a short book. Work starts at 8:30.",
    vocabularyRefs: [
      { word: "毎日", reading: "まいにち", meaning: "every day" },
      { word: "卵", reading: "たまご", meaning: "egg" },
      { word: "電車", reading: "でんしゃ", meaning: "train" },
      { word: "短い", reading: "みじかい", meaning: "short" },
    ],
    grammarRefs: ["～に (time)", "～を (object)", "～て (sequence)", "～で (action location)"],
    questions: [
      {
        id: "read_n5_01_q1",
        prompt: "この人は何時に家を出ますか。",
        options: [
          { key: "a", label: "六時半", isCorrect: false },
          { key: "b", label: "七時十五分", isCorrect: true },
          { key: "c", label: "八時半", isCorrect: false },
        ],
        explanation: "The passage states 七時十五分に家を出て (leaves home at 7:15).",
      },
      {
        id: "read_n5_01_q2",
        prompt: "電車の中で何をしますか。",
        options: [
          { key: "a", label: "水を飲みます", isCorrect: false },
          { key: "b", label: "パンを食べます", isCorrect: false },
          { key: "c", label: "本を読みます", isCorrect: true },
        ],
        explanation: "電車の中で短い本を読みます means 'reads a short book on the train'.",
      },
      {
        id: "read_n5_01_q3",
        prompt: "家から駅までどう行きますか。",
        options: [
          { key: "a", label: "歩きます", isCorrect: true },
          { key: "b", label: "電車で行きます", isCorrect: false },
          { key: "c", label: "バスで行きます", isCorrect: false },
        ],
        explanation: "駅まで歩きます clearly states the writer walks to the station.",
      },
    ],
    validationStatus: "draft_original",
  },
  {
    id: "read_n5_02",
    slug: "n5-park-notice",
    title: "図書館のおしらせ",
    titleFurigana: "{図書館|としょかん}のおしらせ",
    jlptLevel: "N5",
    unitId: "n5_u08",
    textType: "notice",
    difficultyScore: 1.2,
    estimatedMinutes: 3,
    bodyPlain:
      "さくら図書館は月曜日が休みです。火曜日から日曜日まで、午前九時から午後六時まで開いています。本は一人五冊まで借りることができます。二週間以内に返してください。飲み物と食べ物は持ち込まないでください。",
    bodyFurigana:
      "さくら{図書館|としょかん}は{月曜日|げつようび}が{休|やす}みです。{火曜日|かようび}から{日曜日|にちようび}まで、{午前|ごぜん}{九時|くじ}から{午後|ごご}{六時|ろくじ}まで{開|あ}いています。{本|ほん}は{一人|ひとり}{五冊|ごさつ}まで{借|か}りることができます。{二週間以内|にしゅうかんいない}に{返|かえ}してください。{飲|の}み{物|もの}と{食|た}べ{物|もの}は{持|も}ち{込|こ}まないでください。",
    sentences: [
      { index: 1, japanese: "さくら図書館は月曜日が休みです。", furigana: "さくら{図書館|としょかん}は{月曜日|げつようび}が{休|やす}みです。", english: "Sakura Library is closed on Mondays." },
      { index: 2, japanese: "火曜日から日曜日まで、午前九時から午後六時まで開いています。", furigana: "{火曜日|かようび}から{日曜日|にちようび}まで、{午前|ごぜん}{九時|くじ}から{午後|ごご}{六時|ろくじ}まで{開|あ}いています。", english: "From Tuesday to Sunday, it is open from 9:00 AM to 6:00 PM." },
      { index: 3, japanese: "本は一人五冊まで借りることができます。", furigana: "{本|ほん}は{一人|ひとり}{五冊|ごさつ}まで{借|か}りることができます。", english: "Each person can borrow up to five books." },
      { index: 4, japanese: "二週間以内に返してください。", furigana: "{二週間以内|にしゅうかんいない}に{返|かえ}してください。", english: "Please return them within two weeks." },
      { index: 5, japanese: "飲み物と食べ物は持ち込まないでください。", furigana: "{飲|の}み{物|もの}と{食|た}べ{物|もの}は{持|も}ち{込|こ}まないでください。", english: "Please do not bring drinks or food inside.", grammarNote: "～ないでください expresses a polite negative request." },
    ],
    translationEn:
      "Sakura Library is closed on Mondays. From Tuesday to Sunday, it is open from 9:00 AM to 6:00 PM. Each person can borrow up to five books. Please return them within two weeks. Please do not bring drinks or food inside.",
    vocabularyRefs: [
      { word: "図書館", reading: "としょかん", meaning: "library" },
      { word: "五冊", reading: "ごさつ", meaning: "five books (counter 冊)" },
      { word: "借りる", reading: "かりる", meaning: "to borrow" },
      { word: "返す", reading: "かえす", meaning: "to return" },
    ],
    grammarRefs: ["～から～まで", "～ことができます", "～てください", "～ないでください"],
    questions: [
      {
        id: "read_n5_02_q1",
        prompt: "この図書館の休みは何曜日ですか。",
        options: [
          { key: "a", label: "月曜日", isCorrect: true },
          { key: "b", label: "土曜日", isCorrect: false },
          { key: "c", label: "日曜日", isCorrect: false },
        ],
        explanation: "The first sentence says 月曜日が休みです.",
      },
      {
        id: "read_n5_02_q2",
        prompt: "一人で本を何冊まで借りられますか。",
        options: [
          { key: "a", label: "二冊", isCorrect: false },
          { key: "b", label: "五冊", isCorrect: true },
          { key: "c", label: "六冊", isCorrect: false },
        ],
        explanation: "一人五冊まで means up to five books per person.",
      },
      {
        id: "read_n5_02_q3",
        prompt: "図書館に持って入ってはいけないものは何ですか。",
        options: [
          { key: "a", label: "本とノート", isCorrect: false },
          { key: "b", label: "飲み物と食べ物", isCorrect: true },
          { key: "c", label: "ペンと消しゴム", isCorrect: false },
        ],
        explanation: "飲み物と食べ物は持ち込まないでください forbids bringing drinks and food.",
      },
    ],
    validationStatus: "draft_original",
  },
  {
    id: "read_n5_03",
    slug: "n5-cafe-message",
    title: "ともだちへのメッセージ",
    titleFurigana: "ともだちへのメッセージ",
    jlptLevel: "N5",
    unitId: "n5_u12",
    textType: "message",
    difficultyScore: 1.3,
    estimatedMinutes: 3,
    bodyPlain:
      "けんじさん、こんにちは。土曜日はいっしょに映画を見ませんか。駅の近くに新しい映画館があります。一時半に北口の前で会いましょう。映画のあとで、小さいカフェでお茶を飲みましょう。だいじょうぶですか。返事を待っています。みき",
    bodyFurigana:
      "けんじさん、こんにちは。{土曜日|どようび}はいっしょに{映画|えいが}を{見|み}ませんか。{駅|えき}の{近|ちか}くに{新|あたら}しい{映画館|えいがかん}があります。{一時半|いちじはん}に{北口|きたぐち}の{前|まえ}で{会|あ}いましょう。{映画|えいが}のあとで、{小|ちい}さいカフェでお{茶|ちゃ}を{飲|の}みましょう。だいじょうぶですか。{返事|へんじ}を{待|ま}っています。みき",
    sentences: [
      { index: 1, japanese: "けんじさん、こんにちは。", furigana: "けんじさん、こんにちは。", english: "Hello, Kenji." },
      { index: 2, japanese: "土曜日はいっしょに映画を見ませんか。", furigana: "{土曜日|どようび}はいっしょに{映画|えいが}を{見|み}ませんか。", english: "Won't you watch a movie together on Saturday?", grammarNote: "～ませんか makes a polite invitation." },
      { index: 3, japanese: "駅の近くに新しい映画館があります。", furigana: "{駅|えき}の{近|ちか}くに{新|あたら}しい{映画館|えいがかん}があります。", english: "There is a new movie theater near the station." },
      { index: 4, japanese: "一時半に北口の前で会いましょう。", furigana: "{一時半|いちじはん}に{北口|きたぐち}の{前|まえ}で{会|あ}いましょう。", english: "Let's meet in front of the north exit at 1:30." },
      { index: 5, japanese: "映画のあとで、小さいカフェでお茶を飲みましょう。", furigana: "{映画|えいが}のあとで、{小|ちい}さいカフェでお{茶|ちゃ}を{飲|の}みましょう。", english: "After the movie, let's have tea at a small cafe." },
      { index: 6, japanese: "だいじょうぶですか。返事を待っています。みき", furigana: "だいじょうぶですか。{返事|へんじ}を{待|ま}っています。みき", english: "Does that work for you? I'm waiting for your reply. — Miki" },
    ],
    translationEn:
      "Hello, Kenji. Would you like to watch a movie together on Saturday? There is a new movie theater near the station. Let's meet in front of the north exit at 1:30. After the movie, let's drink tea at a small cafe. Does that work? Waiting for your reply. — Miki",
    vocabularyRefs: [
      { word: "映画館", reading: "えいがかん", meaning: "movie theater" },
      { word: "北口", reading: "きたぐち", meaning: "north exit" },
      { word: "返事", reading: "へんじ", meaning: "reply" },
    ],
    grammarRefs: ["～ませんか", "～ましょう", "～のあとで", "～ています"],
    questions: [
      {
        id: "read_n5_03_q1",
        prompt: "みきさんとけんじさんはどこで会いますか。",
        options: [
          { key: "a", label: "カフェの中", isCorrect: false },
          { key: "b", label: "駅の北口の前", isCorrect: true },
          { key: "c", label: "映画館のうしろ", isCorrect: false },
        ],
        explanation: "一時半に北口の前で会いましょう specifies meeting in front of the north exit.",
      },
      {
        id: "read_n5_03_q2",
        prompt: "映画を見たあとで何をしますか。",
        options: [
          { key: "a", label: "カフェでお茶を飲みます", isCorrect: true },
          { key: "b", label: "買い物をします", isCorrect: false },
          { key: "c", label: "すぐ家に帰ります", isCorrect: false },
        ],
        explanation: "映画のあとで、小さいカフェでお茶を飲みましょう.",
      },
      {
        id: "read_n5_03_q3",
        prompt: "このメッセージを書いた人は誰ですか。",
        options: [
          { key: "a", label: "けんじさん", isCorrect: false },
          { key: "b", label: "みきさん", isCorrect: true },
          { key: "c", label: "わかりません", isCorrect: false },
        ],
        explanation: "It is addressed to けんじさん and signed みき at the end.",
      },
    ],
    validationStatus: "draft_original",
  },
  {
    id: "read_n5_04",
    slug: "n5-seasons-in-my-town",
    title: "わたしの町の季節",
    titleFurigana: "わたしの{町|まち}の{季節|きせつ}",
    jlptLevel: "N5",
    unitId: "n5_u13",
    textType: "essay",
    difficultyScore: 1.5,
    estimatedMinutes: 4,
    bodyPlain:
      "わたしの町は川と山があります。春はあたたかくて、公園の花がとてもきれいです。夏は暑いですが、夜は少しすずしいです。秋は山が赤や黄色になって、一番好きです。冬は寒くて、よく雪が降ります。どの季節もいいですが、旅行するなら秋がおすすめです。",
    bodyFurigana:
      "わたしの{町|まち}は{川|かわ}と{山|やま}があります。{春|はる}はあたたかくて、{公園|こうえん}の{花|はな}がとてもきれいです。{夏|なつ}は{暑|あつ}いですが、{夜|よる}は{少|すこ}しすずしいです。{秋|あき}は{山|やま}が{赤|あか}や{黄色|きいろ}になって、{一番|いちばん}{好|す}きです。{冬|ふゆ}は{寒|さむ}くて、よく{雪|ゆき}が{降|ふ}ります。どの{季節|きせつ}もいいですが、{旅行|りょこう}するなら{秋|あき}がおすすめです。",
    sentences: [
      { index: 1, japanese: "わたしの町は川と山があります。", furigana: "わたしの{町|まち}は{川|かわ}と{山|やま}があります。", english: "My town has a river and mountains." },
      { index: 2, japanese: "春はあたたかくて、公園の花がとてもきれいです。", furigana: "{春|はる}はあたたかくて、{公園|こうえん}の{花|はな}がとてもきれいです。", english: "Spring is warm, and the flowers in the park are very pretty." },
      { index: 3, japanese: "夏は暑いですが、夜は少しすずしいです。", furigana: "{夏|なつ}は{暑|あつ}いですが、{夜|よる}は{少|すこ}しすずしいです。", english: "Summer is hot, but the nights are a little cool." },
      { index: 4, japanese: "秋は山が赤や黄色になって、一番好きです。", furigana: "{秋|あき}は{山|やま}が{赤|あか}や{黄色|きいろ}になって、{一番|いちばん}{好|す}きです。", english: "In autumn the mountains turn red and yellow, so I like it best." },
      { index: 5, japanese: "冬は寒くて、よく雪が降ります。", furigana: "{冬|ふゆ}は{寒|さむ}くて、よく{雪|ゆき}が{降|ふ}ります。", english: "Winter is cold and it often snows." },
      { index: 6, japanese: "どの季節もいいですが、旅行するなら秋がおすすめです。", furigana: "どの{季節|きせつ}もいいですが、{旅行|りょこう}するなら{秋|あき}がおすすめです。", english: "Every season is nice, but if you're traveling, autumn is recommended." },
    ],
    translationEn:
      "My town has a river and mountains. Spring is warm, and the flowers in the park are very pretty. Summer is hot, but the nights are a bit cool. In autumn the mountains turn red and yellow, so I like it best. Winter is cold, and it often snows. Every season is nice, but if you visit, I recommend autumn.",
    vocabularyRefs: [
      { word: "季節", reading: "きせつ", meaning: "season" },
      { word: "公園", reading: "こうえん", meaning: "park" },
      { word: "旅行", reading: "りょこう", meaning: "travel" },
    ],
    grammarRefs: ["い-adj くて", "～が (contrast)", "～一番好き", "～なら"],
    questions: [
      {
        id: "read_n5_04_q1",
        prompt: "この人が一番好きな季節はどれですか。",
        options: [
          { key: "a", label: "春", isCorrect: false },
          { key: "b", label: "夏", isCorrect: false },
          { key: "c", label: "秋", isCorrect: true },
        ],
        explanation: "秋は山が赤や黄色になって、一番好きです.",
      },
      {
        id: "read_n5_04_q2",
        prompt: "この町の夏はどうですか。",
        options: [
          { key: "a", label: "暑いが、夜は少しすずしい", isCorrect: true },
          { key: "b", label: "とても寒くて、雪が降る", isCorrect: false },
          { key: "c", label: "あたたかくて、花が多い", isCorrect: false },
        ],
        explanation: "夏は暑いですが、夜は少しすずしいです.",
      },
      {
        id: "read_n5_04_q3",
        prompt: "旅行するならどの季節がいいと言っていますか。",
        options: [
          { key: "a", label: "春", isCorrect: false },
          { key: "b", label: "秋", isCorrect: true },
          { key: "c", label: "冬", isCorrect: false },
        ],
        explanation: "旅行するなら秋がおすすめです.",
      },
    ],
    validationStatus: "draft_original",
  },

  // =========================================================================
  // N4 (4 passages)
  // =========================================================================
  {
    id: "read_n4_01",
    slug: "n4-bicycle-repair",
    title: "自転車を直した日",
    titleFurigana: "{自転車|じてんしゃ}を{直|なお}した{日|ひ}",
    jlptLevel: "N4",
    unitId: "n4_u03",
    textType: "diary",
    difficultyScore: 2.1,
    estimatedMinutes: 4,
    bodyPlain:
      "きのう、駅へ行く途中で自転車のタイヤがパンクしてしまった。近くに自転車屋がなかったので、どうしようかと思った。すると、近所のおじいさんが声をかけてくれて、自分の家にある道具を貸してくれた。二人で三十分くらいかけて直してもらった。おかげで大事な約束に遅れずにすんだ。今度お礼にお茶を持って行こうと思っている。",
    bodyFurigana:
      "きのう、{駅|えき}へ{行|い}く{途中|とちゅう}で{自転車|じてんしゃ}のタイヤがパンクしてしまった。{近|ちか}くに{自転車屋|じてんしゃや}がなかったので、どうしようかと{思|おも}った。すると、{近所|きんじょ}のおじいさんが{声|こえ}をかけてくれて、{自分|じぶん}の{家|いえ}にある{道具|どうぐ}を{貸|か}してくれた。{二人|ふたり}で{三十分|さんじゅっぷん}くらいかけて{直|なお}してもらった。おかげで{大事|だいじ}な{約束|やくそく}に{遅|おく}れずにすんだ。{今度|こんど}お{礼|れい}にお{茶|ちゃ}を{持|も}って{行|い}こうと{思|おも}っている。",
    sentences: [
      { index: 1, japanese: "きのう、駅へ行く途中で自転車のタイヤがパンクしてしまった。", furigana: "きのう、{駅|えき}へ{行|い}く{途中|とちゅう}で{自転車|じてんしゃ}のタイヤがパンクしてしまった。", english: "Yesterday, on the way to the station, my bicycle tire got a flat.", grammarNote: "～てしまう adds an unintended/regrettable nuance." },
      { index: 2, japanese: "近くに自転車屋がなかったので、どうしようかと思った。", furigana: "{近|ちか}くに{自転車屋|じてんしゃや}がなかったので、どうしようかと{思|おも}った。", english: "There was no bike shop nearby, so I wondered what to do." },
      { index: 3, japanese: "すると、近所のおじいさんが声をかけてくれて、自分の家にある道具を貸してくれた。", furigana: "すると、{近所|きんじょ}のおじいさんが{声|こえ}をかけてくれて、{自分|じぶん}の{家|いえ}にある{道具|どうぐ}を{貸|か}してくれた。", english: "Then a neighborly older man called out to me and lent me tools from his house.", grammarNote: "～てくれる emphasizes a favor done for the speaker." },
      { index: 4, japanese: "二人で三十分くらいかけて直してもらった。", furigana: "{二人|ふたり}で{三十分|さんじゅっぷん}くらいかけて{直|なお}してもらった。", english: "We spent about thirty minutes together getting it fixed." },
      { index: 5, japanese: "おかげで大事な約束に遅れずにすんだ。", furigana: "おかげで{大事|だいじ}な{約束|やくそく}に{遅|おく}れずにすんだ。", english: "Thanks to that, I managed not to be late for my important appointment." },
      { index: 6, japanese: "今度お礼にお茶を持って行こうと思っている。", furigana: "{今度|こんど}お{礼|れい}にお{茶|ちゃ}を{持|も}って{行|い}こうと{思|おも}っている。", english: "I'm thinking of bringing him tea next time to say thank you." },
    ],
    translationEn:
      "Yesterday, on the way to the station, my bicycle tire got a flat. There was no bike shop nearby, so I wondered what to do. Then a neighborhood elderly man called out to me and lent me tools from his house. Together we spent about thirty minutes fixing it. Thanks to him, I managed not to be late for my important appointment. I plan to bring him some tea next time to thank him.",
    vocabularyRefs: [
      { word: "途中", reading: "とちゅう", meaning: "on the way" },
      { word: "道具", reading: "どうぐ", meaning: "tool" },
      { word: "お礼", reading: "おれい", meaning: "thanks; token of gratitude" },
    ],
    grammarRefs: ["～てしまう", "～ので", "～てくれる", "～てもらう", "～ようと思っている"],
    questions: [
      {
        id: "read_n4_01_q1",
        prompt: "どうして困っていましたか。",
        options: [
          { key: "a", label: "自転車がパンクして、近くに店がなかったから", isCorrect: true },
          { key: "b", label: "駅の場所が分からなかったから", isCorrect: false },
          { key: "c", label: "お茶を家に忘れたから", isCorrect: false },
        ],
        explanation: "The tire went flat and there was no bike shop nearby.",
      },
      {
        id: "read_n4_01_q2",
        prompt: "近所のおじいさんは何をしてくれましたか。",
        options: [
          { key: "a", label: "駅まで車で送ってくれた", isCorrect: false },
          { key: "b", label: "道具を貸して、一緒に直してくれた", isCorrect: true },
          { key: "c", label: "新しい自転車を買ってくれた", isCorrect: false },
        ],
        explanation: "He lent his tools and helped repair the tire over 30 minutes.",
      },
      {
        id: "read_n4_01_q3",
        prompt: "書き手は今度何をするつもりですか。",
        options: [
          { key: "a", label: "お礼にお茶を持って行く", isCorrect: true },
          { key: "b", label: "自転車を捨てる", isCorrect: false },
          { key: "c", label: "道具を新しく買う", isCorrect: false },
        ],
        explanation: "今度お礼にお茶を持って行こうと思っている.",
      },
    ],
    validationStatus: "draft_original",
  },
  {
    id: "read_n4_02",
    slug: "n4-community-cleanup",
    title: "町のそうじイベント案内",
    titleFurigana: "{町|まち}のそうじイベント{案内|あんない}",
    jlptLevel: "N4",
    unitId: "n4_u07",
    textType: "announcement",
    difficultyScore: 2.3,
    estimatedMinutes: 4,
    bodyPlain:
      "来月の第一日曜日に、川沿いの公園をきれいにするために、みんなでそうじを行います。雨の場合は次の週の同じ時間に延期します。参加したい人は、今週の金曜日までに町内会のポストにメモを入れてください。軍手とごみ袋は用意してありますので、動きやすい服で来てください。終わったあと、冷たい麦茶を配る予定です。",
    bodyFurigana:
      "{来月|らいげつ}の{第一日曜日|だいいちにちようび}に、{川沿|かわぞ}いの{公園|こうえん}をきれいにするために、みんなでそうじを{行|おこな}います。{雨|あめ}の{場合|ばあい}は{次|つぎ}の{週|しゅう}の{同|おな}じ{時間|じかん}に{延期|えんき}します。{参加|さんか}したい{人|ひと}は、{今週|こんしゅう}の{金曜日|きんようび}までに{町内会|ちょうないかい}のポストにメモを{入|い}れてください。{軍手|ぐんて}とごみ{袋|ぶくろ}は{用意|ようい}してありますので、{動|うご}きやすい{服|ふく}で{来|き}てください。{終|お}わったあと、{冷|つめ}たい{麦茶|むぎちゃ}を{配|くば}る{予定|よてい}です。",
    sentences: [
      { index: 1, japanese: "来月の第一日曜日に、川沿いの公園をきれいにするために、みんなでそうじを行います。", furigana: "{来月|らいげつ}の{第一日曜日|だいいちにちようび}に、{川沿|かわぞ}いの{公園|こうえん}をきれいにするために、みんなでそうじを{行|おこな}います。", english: "On the first Sunday of next month, we will clean together in order to tidy up the riverside park." },
      { index: 2, japanese: "雨の場合は次の週の同じ時間に延期します。", furigana: "{雨|あめ}の{場合|ばあい}は{次|つぎ}の{週|しゅう}の{同|おな}じ{時間|じかん}に{延期|えんき}します。", english: "If it rains, it will be postponed to the same time the following week." },
      { index: 3, japanese: "参加したい人は、今週の金曜日までに町内会のポストにメモを入れてください。", furigana: "{参加|さんか}したい{人|ひと}は、{今週|こんしゅう}の{金曜日|きんようび}までに{町内会|ちょうないかい}のポストにメモを{入|い}れてください。", english: "If you wish to join, please put a note in the neighborhood association mailbox by this Friday." },
      { index: 4, japanese: "軍手とごみ袋は用意してありますので、動きやすい服で来てください。", furigana: "{軍手|ぐんて}とごみ{袋|ぶくろ}は{用意|ようい}してありますので、{動|うご}きやすい{服|ふく}で{来|き}てください。", english: "Work gloves and trash bags have been prepared, so please come in easy-to-move clothing.", grammarNote: "～てある indicates a completed state prepared in advance." },
      { index: 5, japanese: "終わったあと、冷たい麦茶を配る予定です。", furigana: "{終|お}わったあと、{冷|つめ}たい{麦茶|むぎちゃ}を{配|くば}る{予定|よてい}です。", english: "After finishing, we plan to hand out cold barley tea." },
    ],
    translationEn:
      "On the first Sunday of next month, everyone will clean together to tidy up the riverside park. In case of rain, it will be postponed to the same time next week. Those who wish to participate should put a note in the neighborhood association mailbox by this Friday. Work gloves and trash bags will be prepared, so please wear comfortable clothes. Afterward, cold barley tea will be handed out.",
    vocabularyRefs: [
      { word: "延期", reading: "えんき", meaning: "postponement" },
      { word: "軍手", reading: "ぐんて", meaning: "cotton work gloves" },
      { word: "配る", reading: "くばる", meaning: "to distribute" },
    ],
    grammarRefs: ["～ために", "～場合", "～までに", "～てある", "～予定です"],
    questions: [
      {
        id: "read_n4_02_q1",
        prompt: "雨が降ったら、そうじはどうなりますか。",
        options: [
          { key: "a", label: "中止になる", isCorrect: false },
          { key: "b", label: "次の週に延期される", isCorrect: true },
          { key: "c", label: "室内で行う", isCorrect: false },
        ],
        explanation: "雨の場合は次の週の同じ時間に延期します.",
      },
      {
        id: "read_n4_02_q2",
        prompt: "参加する人が自分で用意しないといけないのはどれですか。",
        options: [
          { key: "a", label: "動きやすい服", isCorrect: true },
          { key: "b", label: "軍手", isCorrect: false },
          { key: "c", label: "ごみ袋", isCorrect: false },
        ],
        explanation: "Gloves and trash bags are already prepared (用意してある); participants should wear comfortable clothing.",
      },
      {
        id: "read_n4_02_q3",
        prompt: "申し込みの締め切りはいつですか。",
        options: [
          { key: "a", label: "今週の金曜日まで", isCorrect: true },
          { key: "b", label: "来月の第一日曜日まで", isCorrect: false },
          { key: "c", label: "次の週の月曜日まで", isCorrect: false },
        ],
        explanation: "今週の金曜日までに町内会のポストにメモを入れてください.",
      },
    ],
    validationStatus: "draft_original",
  },
  {
    id: "read_n4_03",
    slug: "n4-learning-to-cook",
    title: "自炊を始めてから",
    titleFurigana: "{自炊|じすい}を{始|はじ}めてから",
    jlptLevel: "N4",
    unitId: "n4_u09",
    textType: "essay",
    difficultyScore: 2.5,
    estimatedMinutes: 4,
    bodyPlain:
      "大学に入る前は、自分で料理を作ったことがほとんどなかった。一人暮らしを始めたばかりのころは、毎日コンビニのお弁当ばかり買っていた。しかし、お金がどんどんなくなるので、少しずつ自炊をしてみることにした。最初は野菜を切るのにも時間がかかったが、最近は三十分以内に二品作れるようになった。自分で作ると、野菜が多く食べられるし、体調もよくなった気がする。",
    bodyFurigana:
      "{大学|だいがく}に{入|はい}る{前|まえ}は、{自分|じぶん}で{料理|りょうり}を{作|つく}ったことがほとんどなかった。{一人暮|ひとりぐ}らしを{始|はじ}めたばかりのころは、{毎日|まいにち}コンビニのお{弁当|べんとう}ばかり{買|か}っていた。しかし、お{金|かね}がどんどんなくなるので、{少|すこ}しずつ{自炊|じすい}をしてみることにした。{最初|さいしょ}は{野菜|やさい}を{切|き}るのにも{時間|じかん}がかかったが、{最近|さいきん}は{三十分以内|さんじゅっぷんいない}に{二品|にしん}{作|つく}れるようになった。{自分|じぶん}で{作|つく}ると、{野菜|やさい}が{多|おお}く{食|た}べられるし、{体調|たいちょう}もよくなった{気|き}がする。",
    sentences: [
      { index: 1, japanese: "大学に入る前は、自分で料理を作ったことがほとんどなかった。", furigana: "{大学|だいがく}に{入|はい}る{前|まえ}は、{自分|じぶん}で{料理|りょうり}を{作|つく}ったことがほとんどなかった。", english: "Before entering university, I had hardly ever cooked for myself." },
      { index: 2, japanese: "一人暮らしを始めたばかりのころは、毎日コンビニのお弁当ばかり買っていた。", furigana: "{一人暮|ひとりぐ}らしを{始|はじ}めたばかりのころは、{毎日|まいにち}コンビニのお{弁当|べんとう}ばかり{買|か}っていた。", english: "Right after starting to live alone, I bought nothing but convenience store bento every day." },
      { index: 3, japanese: "しかし、お金がどんどんなくなるので、少しずつ自炊をしてみることにした。", furigana: "しかし、お{金|かね}がどんどんなくなるので、{少|すこ}しずつ{自炊|じすい}をしてみることにした。", english: "However, my money kept running out, so I decided to try cooking for myself little by little." },
      { index: 4, japanese: "最初は野菜を切るのにも時間がかかったが、最近は三十分以内に二品作れるようになった。", furigana: "{最初|さいしょ}は{野菜|やさい}を{切|き}るのにも{時間|じかん}がかかったが、{最近|さいきん}は{三十分以内|さんじゅっぷんいない}に{二品|にしん}{作|つく}れるようになった。", english: "At first even chopping vegetables took time, but lately I've become able to make two dishes within thirty minutes." },
      { index: 5, japanese: "自分で作ると、野菜が多く食べられるし、体調もよくなった気がする。", furigana: "{自分|じぶん}で{作|つく}ると、{野菜|やさい}が{多|おお}く{食|た}べられるし、{体調|たいちょう}もよくなった{気|き}がする。", english: "When I cook myself, I can eat more vegetables, and I feel like my health has improved too." },
    ],
    translationEn:
      "Before entering university, I had hardly ever cooked for myself. When I first started living alone, I bought only convenience store bentos every day. However, my money kept disappearing quickly, so I decided to try cooking little by little. At first even cutting vegetables took time, but lately I can make two dishes within thirty minutes. Cooking myself lets me eat more vegetables, and I feel my health has improved.",
    vocabularyRefs: [
      { word: "自炊", reading: "じすい", meaning: "cooking for oneself" },
      { word: "一人暮らし", reading: "ひとりぐらし", meaning: "living alone" },
      { word: "体調", reading: "たいちょう", meaning: "physical condition" },
    ],
    grammarRefs: ["～たことがある", "～たばかり", "～てみる", "～ことにする", "～ようになる"],
    questions: [
      {
        id: "read_n4_03_q1",
        prompt: "どうして自炊を始めましたか。",
        options: [
          { key: "a", label: "コンビニのお弁当ばかりでお金がなくなったから", isCorrect: true },
          { key: "b", label: "近くにコンビニがなかったから", isCorrect: false },
          { key: "c", label: "友達に頼まれたから", isCorrect: false },
        ],
        explanation: "お金がどんどんなくなるので、少しずつ自炊をしてみることにした.",
      },
      {
        id: "read_n4_03_q2",
        prompt: "最近の書き手はどうなりましたか。",
        options: [
          { key: "a", label: "野菜を切るのをやめた", isCorrect: false },
          { key: "b", label: "三十分以内に二品作れるようになった", isCorrect: true },
          { key: "c", label: "また毎日お弁当を買っている", isCorrect: false },
        ],
        explanation: "最近は三十分以内に二品作れるようになった.",
      },
      {
        id: "read_n4_03_q3",
        prompt: "自炊の良い点として書かれていないものはどれですか。",
        options: [
          { key: "a", label: "野菜が多く食べられる", isCorrect: false },
          { key: "b", label: "体調がよくなった気がする", isCorrect: false },
          { key: "c", label: "全く時間がかからない", isCorrect: true },
        ],
        explanation: "Cooking still takes up to 30 minutes; it does not claim zero time is needed.",
      },
    ],
    validationStatus: "draft_original",
  },
  {
    id: "read_n4_04",
    slug: "n4-schedule-email",
    title: "打ち合わせの日程について",
    titleFurigana: "{打|う}ち{合|あ}わせの{日程|にってい}について",
    jlptLevel: "N4",
    unitId: "n4_u14",
    textType: "email",
    difficultyScore: 2.6,
    estimatedMinutes: 4,
    bodyPlain:
      "鈴木様　いつもお世話になっております。田中です。来週の火曜日にお約束していた打ち合わせについてご連絡します。急な仕事が入ってしまい、火曜日の午後は会社を出られないようです。もしよろしければ、水曜日の午前十時か、木曜日の午後二時に変更させていただけないでしょうか。ご都合の良い時間を教えていただけますと助かります。よろしくお願いいたします。",
    bodyFurigana:
      "{鈴木|すずき}{様|さま}　いつもお{世話|せわ}になっております。{田中|たなか}です。{来週|らいしゅう}の{火曜日|かようび}にお{約束|やくそく}していた{打|う}ち{合|あ}わせについてご{連絡|れんらく}します。{急|きゅう}な{仕事|しごと}が{入|はい}ってしまい、{火曜日|かようび}の{午後|ごご}は{会社|かいしゃ}を{出|で}られないようです。もしよろしければ、{水曜日|すいようび}の{午前十時|ごぜんじゅうじ}か、{木曜日|もくようび}の{午後二時|ごごにじ}に{変更|へんこう}させていただけないでしょうか。ご{都合|つごう}の{良|い}い{時間|じかん}を{教|おし}えていただけますと{助|たす}かります。よろしくお願いいたします。",
    sentences: [
      { index: 1, japanese: "鈴木様　いつもお世話になっております。田中です。", furigana: "{鈴木|すずき}{様|さま}　いつもお{世話|せわ}になっております。{田中|たなか}です。", english: "Dear Mr./Ms. Suzuki, Thank you for your continued support. This is Tanaka." },
      { index: 2, japanese: "来週の火曜日にお約束していた打ち合わせについてご連絡します。", furigana: "{来週|らいしゅう}の{火曜日|かようび}にお{約束|やくそく}していた{打|う}ち{合|あ}わせについてご{連絡|れんらく}します。", english: "I am writing regarding the meeting we scheduled for next Tuesday." },
      { index: 3, japanese: "急な仕事が入ってしまい、火曜日の午後は会社を出られないようです。", furigana: "{急|きゅう}な{仕事|しごと}が{入|はい}ってしまい、{火曜日|かようび}の{午後|ごご}は{会社|かいしゃ}を{出|で}られないようです。", english: "An urgent task came up, and it seems I cannot leave the office Tuesday afternoon." },
      { index: 4, japanese: "もしよろしければ、水曜日の午前十時か、木曜日の午後二時に変更させていただけないでしょうか。", furigana: "もしよろしければ、{水曜日|すいようび}の{午前十時|ごぜんじゅうじ}か、{木曜日|もくようび}の{午後二時|ごごにじ}に{変更|へんこう}させていただけないでしょうか。", english: "If it works for you, could we move it to Wednesday at 10 AM or Thursday at 2 PM?", grammarNote: "～させていただけないでしょうか is a very polite request using causative + humble receiving." },
      { index: 5, japanese: "ご都合の良い時間を教えていただけますと助かります。よろしくお願いいたします。", furigana: "ご{都合|つごう}の{良|い}い{時間|じかん}を{教|おし}えていただけますと{助|たす}かります。よろしくお願いいたします。", english: "I would appreciate it if you could let me know which time is convenient. Best regards." },
    ],
    translationEn:
      "Dear Suzuki, thank you for your continued support. This is Tanaka. I am writing about the meeting scheduled for next Tuesday. Urgent work came up, and it appears I won't be able to leave the office Tuesday afternoon. If possible, could we reschedule to Wednesday at 10:00 AM or Thursday at 2:00 PM? I would appreciate it if you could let me know which time works best. Best regards.",
    vocabularyRefs: [
      { word: "打ち合わせ", reading: "うちあわせ", meaning: "meeting; discussion" },
      { word: "変更", reading: "へんこう", meaning: "change; reschedule" },
      { word: "都合", reading: "つごう", meaning: "convenience; schedule" },
    ],
    grammarRefs: ["お～する / ご～する", "～ようです", "～させていただけないでしょうか", "～と助かります"],
    questions: [
      {
        id: "read_n4_04_q1",
        prompt: "田中さんがメールを送った理由は何ですか。",
        options: [
          { key: "a", label: "打ち合わせの日程を変えたいから", isCorrect: true },
          { key: "b", label: "新しい仕事をお願いしたいから", isCorrect: false },
          { key: "c", label: "打ち合わせのお礼を言いたいから", isCorrect: false },
        ],
        explanation: "Tanaka asks to reschedule Tuesday's meeting due to urgent work.",
      },
      {
        id: "read_n4_04_q2",
        prompt: "田中さんが提案している時間はどれですか。",
        options: [
          { key: "a", label: "火曜日の午後二時", isCorrect: false },
          { key: "b", label: "水曜日の午前十時か木曜日の午後二時", isCorrect: true },
          { key: "c", label: "水曜日の午後二時か金曜日", isCorrect: false },
        ],
        explanation: "水曜日の午前十時か、木曜日の午後二時.",
      },
      {
        id: "read_n4_04_q3",
        prompt: "「火曜日の午後は会社を出られない」のはどうしてですか。",
        options: [
          { key: "a", label: "急な仕事が入ったから", isCorrect: true },
          { key: "b", label: "電車が止まっているから", isCorrect: false },
          { key: "c", label: "病気になったから", isCorrect: false },
        ],
        explanation: "急な仕事が入ってしまい explains the conflict.",
      },
    ],
    validationStatus: "draft_original",
  },

  // =========================================================================
  // N3 (4 passages)
  // =========================================================================
  {
    id: "read_n3_01",
    slug: "n3-small-notebooks",
    title: "小さなメモ帳の力",
    titleFurigana: "{小|ちい}さなメモ{帳|ちょう}の{力|ちから}",
    jlptLevel: "N3",
    unitId: "n3_u03",
    textType: "essay",
    difficultyScore: 3.1,
    estimatedMinutes: 5,
    bodyPlain:
      "スマートフォンのアプリを使えば、思いついたことをすぐに記録できる。それにもかかわらず、最近あえて紙のメモ帳を持ち歩くようになった。画面を見ながら入力していると、通知が来て集中が切れてしまいがちだからだ。紙に手で書くと、あとから見返すたびにその場の景色まで思い出すことができる。もちろん、予定の管理にはデジタルの方が便利だが、考えを整理したいときはアナログの良さを見直す価値があると思う。",
    bodyFurigana:
      "スマートフォンのアプリを{使|つか}えば、{思|おも}いついたことをすぐに{記録|きろく}できる。それにもかかわらず、{最近|さいきん}あえて{紙|かみ}のメモ{帳|ちょう}を{持|も}ち{歩|ある}くようになった。{画面|がめん}を{見|み}ながら{入力|にゅうりょく}していると、{通知|つうち}が{来|き}て{集中|しゅうちゅう}が{切|き}れてしまいがちだからだ。{紙|かみ}に{手|て}で{書|か}くと、あとから{見返|みかえ}すたびにその{場|ば}の{景色|けしき}まで{思|おも}い{出|だ}すことができる。もちろん、{予定|よてい}の{管理|かんり}にはデジタルの{方|ほう}が{便利|べんり}だが、{考|かんが}えを{整理|せいり}したいときはアナログの{良|よ}さを{見直|みなお}す{価値|かち}があると{思|おも}う。",
    sentences: [
      { index: 1, japanese: "スマートフォンのアプリを使えば、思いついたことをすぐに記録できる。", furigana: "スマートフォンのアプリを{使|つか}えば、{思|おも}いついたことをすぐに{記録|きろく}できる。", english: "Using a smartphone app, you can quickly record anything that comes to mind." },
      { index: 2, japanese: "それにもかかわらず、最近あえて紙のメモ帳を持ち歩くようになった。", furigana: "それにもかかわらず、{最近|さいきん}あえて{紙|かみ}のメモ{帳|ちょう}を{持|も}ち{歩|ある}くようになった。", english: "Despite that, I have recently started deliberately carrying a paper notebook." },
      { index: 3, japanese: "画面を見ながら入力していると、通知が来て集中が切れてしまいがちだからだ。", furigana: "{画面|がめん}を{見|み}ながら{入力|にゅうりょく}していると、{通知|つうち}が{来|き}て{集中|しゅうちゅう}が{切|き}れてしまいがちだからだ。", english: "That's because when typing on a screen, notifications tend to arrive and break my focus.", grammarNote: "～がち expresses an unwanted tendency." },
      { index: 4, japanese: "紙に手で書くと、あとから見返すたびにその場の景色まで思い出すことができる。", furigana: "{紙|かみ}に{手|て}で{書|か}くと、あとから{見返|みかえ}すたびにその{場|ば}の{景色|けしき}まで{思|おも}い{出|だ}すことができる。", english: "When I write by hand on paper, every time I look back at it I can even recall the scenery of that moment." },
      { index: 5, japanese: "もちろん、予定の管理にはデジタルの方が便利だが、考えを整理したいときはアナログの良さを見直す価値があると思う。", furigana: "もちろん、{予定|よてい}の{管理|かんり}にはデジタルの{方|ほう}が{便利|べんり}だが、{考|かんが}えを{整理|せいり}したいときはアナログの{良|よ}さを{見直|みなお}す{価値|かち}があると{思|おも}う。", english: "Of course digital is more convenient for schedules, yet when organizing thoughts, I think analog is worth reconsidering." },
    ],
    translationEn:
      "Using a smartphone app lets you record ideas immediately. Even so, lately I've deliberately begun carrying a paper notebook. Typing on a screen invites notifications that easily break my focus. Writing by hand lets me recall even the scene around me whenever I reread the note. Digital tools are certainly better for managing schedules, yet when sorting out thoughts, analog tools are worth revisiting.",
    vocabularyRefs: [
      { word: "記録", reading: "きろく", meaning: "record; log" },
      { word: "通知", reading: "つうち", meaning: "notification" },
      { word: "価値", reading: "かち", meaning: "value; worth" },
    ],
    grammarRefs: ["それにもかかわらず", "～がち", "～たびに", "～見直す"],
    questions: [
      {
        id: "read_n3_01_q1",
        prompt: "筆者がスマホではなく紙のメモ帳を持ち歩く一番の理由は何か。",
        options: [
          { key: "a", label: "スマホの電池がすぐ切れるから", isCorrect: false },
          { key: "b", label: "通知で集中が切れず、記憶に残りやすいから", isCorrect: true },
          { key: "c", label: "予定の管理がデジタルより速いから", isCorrect: false },
        ],
        explanation: "The author cites fewer distractions from notifications and stronger memory recall.",
      },
      {
        id: "read_n3_01_q2",
        prompt: "予定の管理についてはどう考えているか。",
        options: [
          { key: "a", label: "デジタルの方が便利だ", isCorrect: true },
          { key: "b", label: "紙のメモ帳の方が便利だ", isCorrect: false },
          { key: "c", label: "どちらも必要ない", isCorrect: false },
        ],
        explanation: "予定の管理にはデジタルの方が便利だが explicitly states digital wins for schedules.",
      },
      {
        id: "read_n3_01_q3",
        prompt: "この文章に最も合うまとめはどれか。",
        options: [
          { key: "a", label: "スマホはすべて捨てるべきだ", isCorrect: false },
          { key: "b", label: "目的に応じてデジタルと紙を使い分けるのが良い", isCorrect: true },
          { key: "c", label: "アナログの道具は古くて使いにくい", isCorrect: false },
        ],
        explanation: "The author balances digital schedules with analog thinking.",
      },
    ],
    validationStatus: "draft_original",
  },
  {
    id: "read_n3_02",
    slug: "n3-morning-walk-habit",
    title: "早朝の散歩で気づいたこと",
    titleFurigana: "{早朝|そうちょう}の{散歩|さんぽ}で{気|き}づいたこと",
    jlptLevel: "N3",
    unitId: "n3_u07",
    textType: "essay",
    difficultyScore: 3.3,
    estimatedMinutes: 5,
    bodyPlain:
      "在宅勤務が増えて以来、一日中部屋から出ない日が続いていた。このままでは運動不足になると思い、毎朝二十分だけ近所を歩くことにした。最初は眠くてやめようかと思ったが、続けていくうちに、昼間とは全く違う町の顔が見えてきた。パン屋の開店前の香りや、いつもより元気な鳥の声など、今まで気づかなかった小さな発見ばかりだった。おかげで気分転換になるだけでなく、午前中の仕事の効率も上がった。",
    bodyFurigana:
      "{在宅勤務|ざいたくきんむ}が{増|ふ}えて{以来|いらい}、{一日中|いちにちじゅう}{部屋|へや}から{出|で}ない{日|ひ}が{続|つづ}いていた。このままでは{運動不足|うんどうぶそく}になると{思|おも}い、{毎朝|まいあさ}{二十分|にじゅっぷん}だけ{近所|きんじょ}を{歩|ある}くことにした。{最初|さいしょ}は{眠|ねむ}くてやめようかと{思|おも}ったが、{続|つづ}けていくうちに、{昼間|ひるま}とは{全|まった}く{違|ちが}う{町|まち}の{顔|かお}が{見|み}えてきた。パン{屋|や}の{開店前|かいてんまえ}の{香|かお}りや、いつもより{元気|げんき}な{鳥|とり}の{声|こえ}など、{今|いま}まで{気|き}づかなかった{小|ちい}さな{発見|はっけん}ばかりだった。おかげで{気分転換|きぶんてんかん}になるだけでなく、{午前中|ごぜんちゅう}の{仕事|しごと}の{効率|こうりつ}も{上|あ}がった。",
    sentences: [
      { index: 1, japanese: "在宅勤務が増えて以来、一日中部屋から出ない日が続いていた。", furigana: "{在宅勤務|ざいたくきんむ}が{増|ふ}えて{以来|いらい}、{一日中|いちにちじゅう}{部屋|へや}から{出|で}ない{日|ひ}が{続|つづ}いていた。", english: "Ever since working from home increased, days passed without leaving my room." },
      { index: 2, japanese: "このままでは運動不足になると思い、毎朝二十分だけ近所を歩くことにした。", furigana: "このままでは{運動不足|うんどうぶそく}になると{思|おも}い、{毎朝|まいあさ}{二十分|にじゅっぷん}だけ{近所|きんじょ}を{歩|ある}くことにした。", english: "Thinking I would get out of shape if this continued, I decided to walk around my neighborhood for twenty minutes every morning." },
      { index: 3, japanese: "最初は眠くてやめようかと思ったが、続けていくうちに、昼間とは全く違う町の顔が見えてきた。", furigana: "{最初|さいしょ}は{眠|ねむ}くてやめようかと{思|おも}ったが、{続|つづ}けていくうちに、{昼間|ひるま}とは{全|まった}く{違|ちが}う{町|まち}の{顔|かお}が{見|み}えてきた。", english: "At first I was sleepy and thought of quitting, but as I kept it up, a completely different side of town came into view.", grammarNote: "～うちに marks gradual change happening during an ongoing process." },
      { index: 4, japanese: "パン屋の開店前の香りや、いつもより元気な鳥の声など、今まで気づかなかった小さな発見ばかりだった。", furigana: "パン{屋|や}の{開店前|かいてんまえ}の{香|かお}りや、いつもより{元気|げんき}な{鳥|とり}の{声|こえ}など、{今|いま}まで{気|き}づかなかった{小|ちい}さな{発見|はっけん}ばかりだった。", english: "The scent of the bakery before opening and lively birdsong—it was full of small discoveries I had never noticed." },
      { index: 5, japanese: "おかげで気分転換になるだけでなく、午前中の仕事の効率も上がった。", furigana: "おかげで{気分転換|きぶんてんかん}になるだけでなく、{午前中|ごぜんちゅう}の{仕事|しごと}の{効率|こうりつ}も{上|あ}がった。", english: "Thanks to it, not only is it refreshing, but my morning work efficiency also improved." },
    ],
    translationEn:
      "Since remote work increased, I had days where I never left my room. Worried about lacking exercise, I started walking around the neighborhood for twenty minutes every morning. At first I felt sleepy and considered quitting, yet as I continued, I began noticing a side of town completely different from daytime—bread baking before the shop opens and lively birds. It refreshed my mood and boosted my morning productivity.",
    vocabularyRefs: [
      { word: "在宅勤務", reading: "ざいたくきんむ", meaning: "remote work / WFH" },
      { word: "気分転換", reading: "きぶんてんかん", meaning: "change of pace; refreshment" },
      { word: "効率", reading: "こうりつ", meaning: "efficiency" },
    ],
    grammarRefs: ["～て以来", "～うちに", "～おかげで", "～だけでなく"],
    questions: [
      {
        id: "read_n3_02_q1",
        prompt: "筆者が散歩を始めたきっかけは何か。",
        options: [
          { key: "a", label: "在宅勤務で運動不足になりそうだったから", isCorrect: true },
          { key: "b", label: "パン屋で働きたかったから", isCorrect: false },
          { key: "c", label: "友達に誘われたから", isCorrect: false },
        ],
        explanation: "Worried about lack of exercise from remote work.",
      },
      {
        id: "read_n3_02_q2",
        prompt: "散歩を続けた結果、何が起きたか。",
        options: [
          { key: "a", label: "仕事に集中できなくなった", isCorrect: false },
          { key: "b", label: "気分転換になり、午前中の効率も上がった", isCorrect: true },
          { key: "c", label: "昼間の方が好きになった", isCorrect: false },
        ],
        explanation: "The final sentence directly states both benefits.",
      },
      {
        id: "read_n3_02_q3",
        prompt: "「昼間とは全く違う町の顔」の例はどれか。",
        options: [
          { key: "a", label: "満員電車の混雑", isCorrect: false },
          { key: "b", label: "開店前のパン屋の香りや鳥の声", isCorrect: true },
          { key: "c", label: "夜のネオンの明るさ", isCorrect: false },
        ],
        explanation: "Explicitly illustrated by パン屋の開店前の香り and 鳥の声.",
      },
    ],
    validationStatus: "draft_original",
  },
  {
    id: "read_n3_03",
    slug: "n3-train-etiquette-change",
    title: "静かな車両についてのアンケート",
    titleFurigana: "{静|しず}かな{車両|しゃりょう}についてのアンケート",
    jlptLevel: "N3",
    unitId: "n3_u12",
    textType: "article",
    difficultyScore: 3.4,
    estimatedMinutes: 5,
    bodyPlain:
      "ある鉄道会社が行った調査によれば、通勤電車の中で「静かに過ごしたい」と答えた人は全体の七割を超えた。特に朝の混雑した時間帯は、周囲の音に対して敏感になる人が多いようだ。一方で、観光客や子ども連れの家族にとっては、全く話してはいけない雰囲気は少し窮屈に感じる場合もある。世代や立場によって感じ方が異なるため、単に禁止を増やすのではなく、互いに配慮できる工夫が求められている。",
    bodyFurigana:
      "ある{鉄道会社|てつどうがいしゃ}が{行|おこな}った{調査|ちょうさ}によれば、{通勤電車|つうきんでんしゃ}の{中|なか}で「{静|しず}かに{過|す}ごしたい」と{答|こた}えた{人|ひと}は{全体|ぜんたい}の{七割|ななわり}を{超|こ}えた。{特|とく}に{朝|あさ}の{混雑|こんざつ}した{時間帯|じかんたい}は、{周囲|しゅうい}の{音|おと}に{対|たい}して{敏感|びんかん}になる{人|ひと}が{多|おお}いようだ。{一方|いっぽう}で、{観光客|かんこうきゃく}や{子|こ}ども{連|づ}れの{家族|かぞく}にとっては、{全|まった}く{話|はな}してはいけない{雰囲気|ふんいき}は{少|すこ}し{窮屈|きゅうくつ}に{感|かん}じる{場合|ばあい}もある。{世代|せだい}や{立場|たちば}によって{感|かん}じ{方|かた}が{異|こと}なるため、{単|たん}に{禁止|きんし}を{増|ふ}やすのではなく、{互|たが}いに{配慮|はいりょ}できる{工夫|くふう}が{求|もと}められている。",
    sentences: [
      { index: 1, japanese: "ある鉄道会社が行った調査によれば、通勤電車の中で「静かに過ごしたい」と答えた人は全体の七割を超えた。", furigana: "ある{鉄道会社|てつどうがいしゃ}が{行|おこな}った{調査|ちょうさ}によれば、{通勤電車|つうきんでんしゃ}の{中|なか}で「{静|しず}かに{過|す}ごしたい」と{答|こた}えた{人|ひと}は{全体|ぜんたい}の{七割|ななわり}を{超|こ}えた。", english: "According to a survey conducted by a railway company, over 70% of respondents wanted a quiet commute." },
      { index: 2, japanese: "特に朝の混雑した時間帯は、周囲の音に対して敏感になる人が多いようだ。", furigana: "{特|とく}に{朝|あさ}の{混雑|こんざつ}した{時間帯|じかんたい}は、{周囲|しゅうい}の{音|おと}に{対|たい}して{敏感|びんかん}になる{人|ひと}が{多|おお}いようだ。", english: "Especially during crowded morning hours, many people seem sensitive to surrounding noise." },
      { index: 3, japanese: "一方で、観光客や子ども連れの家族にとっては、全く話してはいけない雰囲気は少し窮屈に感じる場合もある。", furigana: "{一方|いっぽう}で、{観光客|かんこうきゃく}や{子|こ}ども{連|づ}れの{家族|かぞく}にとっては、{全|まった}く{話|はな}してはいけない{雰囲気|ふんいき}は{少|すこ}し{窮屈|きゅうくつ}に{感|かん}じる{場合|ばあい}もある。", english: "On the other hand, tourists and families with children may find an atmosphere prohibiting all conversation slightly stifling." },
      { index: 4, japanese: "世代や立場によって感じ方が異なるため、単に禁止を増やすのではなく、互いに配慮できる工夫が求められている。", furigana: "{世代|せだい}や{立場|たちば}によって{感|かん}じ{方|かた}が{異|こと}なるため、{単|たん}に{禁止|きんし}を{増|ふ}やすのではなく、{互|たが}いに{配慮|はいりょ}できる{工夫|くふう}が{求|もと}められている。", english: "Since perceptions vary by generation and situation, rather than simply adding bans, creative ways to accommodate one another are needed." },
    ],
    translationEn:
      "According to a railway company's survey, over 70% of commuters want a quiet ride. During crowded mornings especially, many grow sensitive to noise. On the other hand, tourists and families with children can feel uncomfortable in an atmosphere forbidding all conversation. Because perspectives vary by generation and situation, solutions encouraging mutual consideration—rather than simply adding bans—are needed.",
    vocabularyRefs: [
      { word: "調査", reading: "ちょうさ", meaning: "survey; investigation" },
      { word: "窮屈", reading: "きゅうくつ", meaning: "cramped; stifling" },
      { word: "配慮", reading: "はいりょ", meaning: "consideration" },
    ],
    grammarRefs: ["～によれば", "～に対して", "～にとって", "～によって", "～のではなく"],
    questions: [
      {
        id: "read_n3_03_q1",
        prompt: "調査で「静かに過ごしたい」と答えた人はどのくらいか。",
        options: [
          { key: "a", label: "半分以下", isCorrect: false },
          { key: "b", label: "七割以上", isCorrect: true },
          { key: "c", label: "約三割", isCorrect: false },
        ],
        explanation: "全体の七割を超えた means over 70%.",
      },
      {
        id: "read_n3_03_q2",
        prompt: "静かすぎる雰囲気を窮屈に感じることがあるのは誰か。",
        options: [
          { key: "a", label: "観光客や子ども連れの家族", isCorrect: true },
          { key: "b", label: "鉄道会社の社員", isCorrect: false },
          { key: "c", label: "朝の通勤客全員", isCorrect: false },
        ],
        explanation: "Explicitly stated in sentence 3.",
      },
      {
        id: "read_n3_03_q3",
        prompt: "この文章が提案している方向性はどれか。",
        options: [
          { key: "a", label: "会話をすべて厳しく禁止する", isCorrect: false },
          { key: "b", label: "互いに配慮できる工夫を考える", isCorrect: true },
          { key: "c", label: "調査をやめて何もしない", isCorrect: false },
        ],
        explanation: "単に禁止を増やすのではなく、互いに配慮できる工夫が求められている.",
      },
    ],
    validationStatus: "draft_original",
  },
  {
    id: "read_n3_04",
    slug: "n3-repair-cafe-report",
    title: "修理カフェの取り組み",
    titleFurigana: "{修理|しゅうり}カフェの{取|と}り{組|く}み",
    jlptLevel: "N3",
    unitId: "n3_u16",
    textType: "article",
    difficultyScore: 3.5,
    estimatedMinutes: 5,
    bodyPlain:
      "壊れた家電や服をすぐ捨てるのではなく、地域の人と一緒に直して使う「修理カフェ」が各地で増えている。参加者は直したい物を持ち込み、ボランティアの助けを借りながら自分で手を動かす。たとえ修理がうまくいかなかったとしても、物の仕組みを知ることで買い替える前に考えるようになるそうだ。ものを長く大切に使う文化は、ごみ削減だけでなく、人とのつながりも生み出している。",
    bodyFurigana:
      "{壊|こわ}れた{家電|かでん}や{服|ふく}をすぐ{捨|す}てるのではなく、{地域|ちいき}の{人|ひと}と{一緒|いっしょ}に{直|なお}して{使|つか}う「{修理|しゅうり}カフェ」が{各地|かくち}で{増|ふ}えている。{参加者|さんかしゃ}は{直|なお}したい{物|もの}を{持|も}ち{込|こ}み、ボランティアの{助|たす}けを{借|か}りながら{自分|じぶん}で{手|て}を{動|うご}かす。たとえ{修理|しゅうり}がうまくいかなかったとしても、{物|もの}の{仕組|しく}みを{知|し}ることで{買|か}い{替|か}える{前|まえ}に{考|かんが}えるようになるそうだ。ものを{長|なが}く{大切|たいせつ}に{使|つか}う{文化|ぶんか}は、ごみ{削減|さくげん}だけでなく、{人|ひと}とのつながりも{生|う}み{出|だ}している。",
    sentences: [
      { index: 1, japanese: "壊れた家電や服をすぐ捨てるのではなく、地域の人と一緒に直して使う「修理カフェ」が各地で増えている。", furigana: "{壊|こわ}れた{家電|かでん}や{服|ふく}をすぐ{捨|す}てるのではなく、{地域|ちいき}の{人|ひと}と{一緒|いっしょ}に{直|なお}して{使|つか}う「{修理|しゅうり}カフェ」が{各地|かくち}で{増|ふ}えている。", english: "Repair cafes where residents fix broken appliances and clothes together instead of discarding them are spreading." },
      { index: 2, japanese: "参加者は直したい物を持ち込み、ボランティアの助けを借りながら自分で手を動かす。", furigana: "{参加者|さんかしゃ}は{直|なお}したい{物|もの}を{持|も}ち{込|こ}み、ボランティアの{助|たす}けを{借|か}りながら{自分|じぶん}で{手|て}を{動|うご}かす。", english: "Participants bring items to repair and work with their own hands alongside volunteers." },
      { index: 3, japanese: "たとえ修理がうまくいかなかったとしても、物の仕組みを知ることで買い替える前に考えるようになるそうだ。", furigana: "たとえ{修理|しゅうり}がうまくいかなかったとしても、{物|もの}の{仕組|しく}みを{知|し}ることで{買|か}い{替|か}える{前|まえ}に{考|かんが}えるようになるそうだ。", english: "Even if the repair fails, learning how things work reportedly encourages people to pause before buying replacements." },
      { index: 4, japanese: "ものを長く大切に使う文化は、ごみ削減だけでなく、人とのつながりも生み出している。", furigana: "ものを{長|なが}く{大切|たいせつ}に{使|つか}う{文化|ぶんか}は、ごみ{削減|さくげん}だけでなく、{人|ひと}とのつながりも{生|う}み{出|だ}している。", english: "The culture of caring for items long-term creates not only waste reduction but also human connection." },
    ],
    translationEn:
      "Repair cafes—where people fix broken appliances and clothes together rather than tossing them—are growing in many towns. Visitors bring items and work hands-on with help from volunteers. Even when a repair fails, understanding how objects work encourages people to think before replacing them. Caring for things longer reduces waste and fosters community ties.",
    vocabularyRefs: [
      { word: "家電", reading: "かでん", meaning: "home appliances" },
      { word: "仕組み", reading: "しくみ", meaning: "mechanism; structure" },
      { word: "削減", reading: "さくげん", meaning: "reduction" },
    ],
    grammarRefs: ["～ながら", "たとえ～としても", "～ことで", "～だけでなく～も"],
    questions: [
      {
        id: "read_n3_04_q1",
        prompt: "修理カフェでは参加者はどうするか。",
        options: [
          { key: "a", label: "ボランティアの助けを借りて自分で直してみる", isCorrect: true },
          { key: "b", label: "新しい家電を安く購入する", isCorrect: false },
          { key: "c", label: "業者にすべて任せて帰る", isCorrect: false },
        ],
        explanation: "Participants work with their own hands alongside volunteers.",
      },
      {
        id: "read_n3_04_q2",
        prompt: "修理がうまくいかなかった場合でも、どんな意味があるか。",
        options: [
          { key: "a", label: "仕組みを知り、買い替える前に考えるようになる", isCorrect: true },
          { key: "b", label: "もう二度と買い物をしなくなる", isCorrect: false },
          { key: "c", label: "ボランティアの費用が戻る", isCorrect: false },
        ],
        explanation: "Stated directly in sentence 3.",
      },
      {
        id: "read_n3_04_q3",
        prompt: "ごみ削減以外の効果として挙げられているものは何か。",
        options: [
          { key: "a", label: "人とのつながり", isCorrect: true },
          { key: "b", label: "交通量の減少", isCorrect: false },
          { key: "c", label: "電気代の節約", isCorrect: false },
        ],
        explanation: "人とのつながりも生み出している.",
      },
    ],
    validationStatus: "draft_original",
  },

  // =========================================================================
  // N2 (3 passages)
  // =========================================================================
  {
    id: "read_n2_01",
    slug: "n2-convenience-vs-attention",
    title: "便利さの裏側で失われつつあるもの",
    titleFurigana: "{便利|べんり}さの{裏側|うらがわ}で{失|うしな}われつつあるもの",
    jlptLevel: "N2",
    unitId: "n2_u02",
    textType: "editorial",
    difficultyScore: 4.1,
    estimatedMinutes: 6,
    bodyPlain:
      "近年、情報を効率的に収集できる仕組みが整ったことで、私たちの日常は飛躍的に便利になった。しかしながら、早く結果にたどり着けるからといって、必ずしも理解が深まるとは限らない。要約された記事だけを次々と読み流していると、筆者が行間に込めた迷いや前提条件を見落としやすくなる。効率そのものが悪いわけではない。ただ、あえて遠回りをして考える時間を確保しない限り、自分の言葉で意見を組み立てる力は育ちにくいのではないだろうか。",
    bodyFurigana:
      "{近年|きんねん}、{情報|じょうほう}を{効率的|こうりつてき}に{収集|しゅうしゅう}できる{仕組|しく}みが{整|ととの}ったことで、{私|わたし}たちの{日常|にちじょう}は{飛躍的|ひやくてき}に{便利|べんり}になった。しかしながら、{早|はや}く{結果|けっか}にたどり{着|つ}けるからといって、{必|かなら}ずしも{理解|りかい}が{深|ふか}まるとは{限|かぎ}らない。{要約|ようやく}された{記事|きじ}だけを{次々|つぎつぎ}と{読|よ}み{流|なが}していると、{筆者|ひっしゃ}が{行間|ぎょうかん}に{込|こ}めた{迷|まよ}いや{前提条件|ぜんていじょうけん}を{見落|みお}としやすくなる。{効率|こうりつ}そのものが{悪|わる}いわけではない。ただ、あえて{遠回|とおまわ}りをして{考|かんが}える{時間|じかん}を{確保|かくほ}しない{限|かぎ}り、{自分|じぶん}の{言葉|ことば}で{意見|いけん}を{組|く}み{立|た}てる{力|ちから}は{育|そだ}ちにくいのではないだろうか。",
    sentences: [
      { index: 1, japanese: "近年、情報を効率的に収集できる仕組みが整ったことで、私たちの日常は飛躍的に便利になった。", furigana: "{近年|きんねん}、{情報|じょうほう}を{効率的|こうりつてき}に{収集|しゅうしゅう}できる{仕組|しく}みが{整|ととの}ったことで、{私|わたし}たちの{日常|にちじょう}は{飛躍的|ひやくてき}に{便利|べんり}になった。", english: "In recent years, systems for collecting information efficiently have made daily life dramatically more convenient." },
      { index: 2, japanese: "しかしながら、早く結果にたどり着けるからといって、必ずしも理解が深まるとは限らない。", furigana: "しかしながら、{早|はや}く{結果|けっか}にたどり{着|つ}けるからといって、{必|かなら}ずしも{理解|りかい}が{深|ふか}まるとは{限|かぎ}らない。", english: "However, reaching answers quickly does not necessarily mean understanding deepens." },
      { index: 3, japanese: "要約された記事だけを次々と読み流していると、筆者が行間に込めた迷いや前提条件を見落としやすくなる。", furigana: "{要約|ようやく}された{記事|きじ}だけを{次々|つぎつぎ}と{読|よ}み{流|なが}していると、{筆者|ひっしゃ}が{行間|ぎょうかん}に{込|こ}めた{迷|まよ}いや{前提条件|ぜんていじょうけん}を{見落|みお}としやすくなる。", english: "Skimming only summarized articles makes it easy to miss the author's nuances and underlying premises." },
      { index: 4, japanese: "効率そのものが悪いわけではない。", furigana: "{効率|こうりつ}そのものが{悪|わる}いわけではない。", english: "Efficiency itself is not bad." },
      { index: 5, japanese: "ただ、あえて遠回りをして考える時間を確保しない限り、自分の言葉で意見を組み立てる力は育ちにくいのではないだろうか。", furigana: "ただ、あえて{遠回|とおまわ}りをして{考|かんが}える{時間|じかん}を{確保|かくほ}しない{限|かぎ}り、{自分|じぶん}の{言葉|ことば}で{意見|いけん}を{組|く}み{立|た}てる{力|ちから}は{育|そだ}ちにくいのではないだろうか。", english: "Yet unless we deliberately take the long way around and secure time to think, the ability to form opinions in our own words will be hard to cultivate." },
    ],
    translationEn:
      "In recent years, efficient information tools have made daily life dramatically more convenient. However, arriving at answers quickly does not necessarily deepen understanding. Skimming only summaries makes it easy to overlook nuances and premises between the lines. Efficiency itself is not the problem; rather, unless we intentionally make time to think carefully, we struggle to build opinions in our own words.",
    vocabularyRefs: [
      { word: "飛躍的", reading: "ひやくてき", meaning: "dramatic; rapid" },
      { word: "行間", reading: "ぎょうかん", meaning: "between the lines" },
      { word: "前提条件", reading: "ぜんていじょうけん", meaning: "precondition; premise" },
    ],
    grammarRefs: ["～からといって～とは限らない", "～わけではない", "～ない限り", "～つつある"],
    questions: [
      {
        id: "read_n2_01_q1",
        prompt: "筆者が「要約された記事だけを読み流す」ことの問題点として挙げているのは何か。",
        options: [
          { key: "a", label: "筆者の迷いや前提条件を見落としやすくなる点", isCorrect: true },
          { key: "b", label: "通信料金が高くなりすぎる点", isCorrect: false },
          { key: "c", label: "効率が下がって時間が足りなくなる点", isCorrect: false },
        ],
        explanation: "Sentence 3 identifies missing nuance (迷い) and premises (前提条件).",
      },
      {
        id: "read_n2_01_q2",
        prompt: "筆者は「効率」そのものをどう評価しているか。",
        options: [
          { key: "a", label: "完全に有害なので排除すべきだ", isCorrect: false },
          { key: "b", label: "効率自体は悪いわけではない", isCorrect: true },
          { key: "c", label: "効率さえあれば理解は自然に深まる", isCorrect: false },
        ],
        explanation: "効率そのものが悪いわけではない clarifies the author's balanced stance.",
      },
      {
        id: "read_n2_01_q3",
        prompt: "筆者の主張に最も近いものはどれか。",
        options: [
          { key: "a", label: "自分の意見を育てるには、あえて時間をかけて考えることが必要だ", isCorrect: true },
          { key: "b", label: "長い文章は読まずに結論だけ確認すべきだ", isCorrect: false },
          { key: "c", label: "情報収集の仕組みは今後必要なくなる", isCorrect: false },
        ],
        explanation: "Matches the final sentence directly.",
      },
    ],
    validationStatus: "draft_original",
  },
  {
    id: "read_n2_02",
    slug: "n2-public-library-policy",
    title: "地域図書館の開館時間延長について",
    titleFurigana: "{地域図書館|ちいきとしょかん}の{開館時間延長|かいかんじかんえんちょう}について",
    jlptLevel: "N2",
    unitId: "n2_u15",
    textType: "announcement",
    difficultyScore: 4.3,
    estimatedMinutes: 6,
    bodyPlain:
      "市内の利用者から寄せられた多数の要望を踏まえ、中央図書館では来月より平日の開館時間を午後八時まで延長することといたしました。ただし、午後六時以降に利用できるのは二階の閲覧室および予約資料の受け取り窓口のみとなります。なお、学生の試験期間にあたる七月と二月については、座席の混雑緩和を目的として事前予約制を導入する予定です。皆様のご理解とご協力を賜りますようお願い申し上げます。",
    bodyFurigana:
      "{市内|しない}の{利用者|りようしゃ}から{寄|よ}せられた{多数|たすう}の{要望|ようぼう}を{踏|ふ}まえ、{中央図書館|ちゅうおうとしょかん}では{来月|らいげつ}より{平日|へいじつ}の{開館時間|かいかんじかん}を{午後八時|ごごはちじ}まで{延長|えんちょう}することといたしました。ただし、{午後六時以降|ごごろくじいこう}に{利用|りよう}できるのは{二階|にかい}の{閲覧室|えつらんしつ}および{予約資料|よやくしりょう}の{受|う}け{取|と}り{窓口|まどぐち}のみとなります。なお、{学生|がくせい}の{試験期間|しけんきかん}にあたる{七月|しちがつ}と{二月|にがつ}については、{座席|ざせき}の{混雑緩和|こんざつかんわ}を{目的|もくてき}として{事前予約制|じぜんよやくせい}を{導入|どうにゅう}する{予定|よてい}です。{皆様|みなさま}のご{理解|りかい}とご{協力|きょうりょく}を{賜|たまわ}りますようお{願|ねが}い{申|もう}し{上|あ}げます。",
    sentences: [
      { index: 1, japanese: "市内の利用者から寄せられた多数の要望を踏まえ、中央図書館では来月より平日の開館時間を午後八時まで延長することといたしました。", furigana: "{市内|しない}の{利用者|りようしゃ}から{寄|よ}せられた{多数|たすう}の{要望|ようぼう}を{踏|ふ}まえ、{中央図書館|ちゅうおうとしょかん}では{来月|らいげつ}より{平日|へいじつ}の{開館時間|かいかんじかん}を{午後八時|ごごはちじ}まで{延長|えんちょう}することといたしました。", english: "Based on numerous requests from residents, the Central Library will extend weekday opening hours until 8:00 PM starting next month." },
      { index: 2, japanese: "ただし、午後六時以降に利用できるのは二階の閲覧室および予約資料の受け取り窓口のみとなります。", furigana: "ただし、{午後六時以降|ごごろくじいこう}に{利用|りよう}できるのは{二階|にかい}の{閲覧室|えつらんしつ}および{予約資料|よやくしりょう}の{受|う}け{取|と}り{窓口|まどぐち}のみとなります。", english: "However, after 6:00 PM, only the second-floor reading room and the reserved-materials pickup desk will remain available." },
      { index: 3, japanese: "なお、学生の試験期間にあたる七月と二月については、座席の混雑緩和を目的として事前予約制を導入する予定です。", furigana: "なお、{学生|がくせい}の{試験期間|しけんきかん}にあたる{七月|しちがつ}と{二月|にがつ}については、{座席|ざせき}の{混雑緩和|こんざつかんわ}を{目的|もくてき}として{事前予約制|じぜんよやくせい}を{導入|どうにゅう}する{予定|よてい}です。", english: "Furthermore, during July and February student exam periods, advance seat reservations will be introduced to ease congestion." },
      { index: 4, japanese: "皆様のご理解とご協力を賜りますようお願い申し上げます。", furigana: "{皆様|みなさま}のご{理解|りかい}とご{協力|きょうりょく}を{賜|たまわ}りますようお{願|ねが}い{申|もう}し{上|あ}げます。", english: "We kindly ask for your understanding and cooperation." },
    ],
    translationEn:
      "In response to numerous resident requests, the Central Library will extend weekday hours until 8:00 PM starting next month. After 6:00 PM, however, only the second-floor reading room and the reserved-materials desk will operate. Additionally, in July and February during student exam seasons, advance reservations will be introduced to ease crowding. Thank you for your understanding and cooperation.",
    vocabularyRefs: [
      { word: "要望", reading: "ようぼう", meaning: "request; demand" },
      { word: "閲覧室", reading: "えつらんしつ", meaning: "reading room" },
      { word: "混雑緩和", reading: "こんざつかんわ", meaning: "easing congestion" },
    ],
    grammarRefs: ["～を踏まえて", "ただし", "なお", "～を目的として", "～のみ"],
    questions: [
      {
        id: "read_n2_02_q1",
        prompt: "平日の午後七時に利用できる場所はどれか。",
        options: [
          { key: "a", label: "二階の閲覧室と予約資料の受け取り窓口", isCorrect: true },
          { key: "b", label: "すべてのフロアと児童コーナー", isCorrect: false },
          { key: "c", label: "午後六時以降は閉館しているため利用できない", isCorrect: false },
        ],
        explanation: "Sentence 2 limits post-6:00 PM access to those two areas.",
      },
      {
        id: "read_n2_02_q2",
        prompt: "事前予約制が導入されるのはいつか。",
        options: [
          { key: "a", label: "毎週の金曜日", isCorrect: false },
          { key: "b", label: "七月と二月", isCorrect: true },
          { key: "c", label: "一年中", isCorrect: false },
        ],
        explanation: "学生の試験期間にあたる七月と二月.",
      },
      {
        id: "read_n2_02_q3",
        prompt: "開館時間を延長した理由は何か。",
        options: [
          { key: "a", label: "利用者から多くの要望があったから", isCorrect: true },
          { key: "b", label: "建物の修理が終わったから", isCorrect: false },
          { key: "c", label: "職員を増やすことが決まったから", isCorrect: false },
        ],
        explanation: "多数の要望を踏まえ states the decision rests on resident feedback.",
      },
    ],
    validationStatus: "draft_original",
  },
  {
    id: "read_n2_03",
    slug: "n2-urban-trees",
    title: "都市の街路樹が果たす役割",
    titleFurigana: "{都市|とし}の{街路樹|がいろじゅ}が{果|は}たす{役割|やくわり}",
    jlptLevel: "N2",
    unitId: "n2_u12",
    textType: "article",
    difficultyScore: 4.5,
    estimatedMinutes: 6,
    bodyPlain:
      "夏場の気温上昇が深刻化するにつれて、都市部における街路樹の役割が改めて注目されている。木陰が路面の温度を下げるのみならず、緑が視界に入ることで心理的な疲労が軽減されるという研究報告もある。一方で、落葉の清掃や根による歩道の持ち上がりといった管理上の負担を無視するわけにはいかない。自治体によっては、樹種の選定を見直すと同時に、地域のボランティアと連携して維持管理を進める動きが広がっている。",
    bodyFurigana:
      "{夏場|なつば}の{気温上昇|きおんじょうしょう}が{深刻化|しんこくか}するにつれて、{都市部|としぶ}における{街路樹|がいろじゅ}の{役割|やくわり}が{改|あらた}めて{注目|ちゅうもく}されている。{木陰|こかげ}が{路面|ろめん}の{温度|おんど}を{下|さ}げるのみならず、{緑|みどり}が{視界|しかい}に{入|はい}ることで{心理的|しんりてき}な{疲労|ひろう}が{軽減|けいげん}されるという{研究報告|けんきゅうほうこく}もある。{一方|いっぽう}で、{落葉|らくよう}の{清掃|せいそう}や{根|ね}による{歩道|ほどう}の{持|も}ち{上|あ}がりといった{管理上|かんりじょう}の{負担|ふたん}を{無視|むし}するわけにはいかない。{自治体|じちたい}によっては、{樹種|じゅしゅ}の{選定|せんてい}を{見直|みなお}すと{同時|どうじ}に、{地域|ちいき}のボランティアと{連携|れんけい}して{維持管理|いじかんり}を{進|すす}める{動|うご}きが{広|ひろ}がっている。",
    sentences: [
      { index: 1, japanese: "夏場の気温上昇が深刻化するにつれて、都市部における街路樹の役割が改めて注目されている。", furigana: "{夏場|なつば}の{気温上昇|きおんじょうしょう}が{深刻化|しんこくか}するにつれて、{都市部|としぶ}における{街路樹|がいろじゅ}の{役割|やくわり}が{改|あらた}めて{注目|ちゅうもく}されている。", english: "As rising summer temperatures worsen, the role of urban street trees is gaining renewed attention." },
      { index: 2, japanese: "木陰が路面の温度を下げるのみならず、緑が視界に入ることで心理的な疲労が軽減されるという研究報告もある。", furigana: "{木陰|こかげ}が{路面|ろめん}の{温度|おんど}を{下|さ}げるのみならず、{緑|みどり}が{視界|しかい}に{入|はい}ることで{心理的|しんりてき}な{疲労|ひろう}が{軽減|けいげん}されるという{研究報告|けんきゅうほうこく}もある。", english: "Not only does tree shade cool pavement surfaces, studies also report that seeing greenery eases mental fatigue." },
      { index: 3, japanese: "一方で、落葉の清掃や根による歩道の持ち上がりといった管理上の負担を無視するわけにはいかない。", furigana: "{一方|いっぽう}で、{落葉|らくよう}の{清掃|せいそう}や{根|ね}による{歩道|ほどう}の{持|も}ち{上|あ}がりといった{管理上|かんりじょう}の{負担|ふたん}を{無視|むし}するわけにはいかない。", english: "On the other hand, maintenance burdens such as sweeping fallen leaves and root-heaved sidewalks cannot be ignored." },
      { index: 4, japanese: "自治体によっては、樹種の選定を見直すと同時に、地域のボランティアと連携して維持管理を進める動きが広がっている。", furigana: "{自治体|じちたい}によっては、{樹種|じゅしゅ}の{選定|せんてい}を{見直|みなお}すと{同時|どうじ}に、{地域|ちいき}のボランティアと{連携|れんけい}して{維持管理|いじかんり}を{進|すす}める{動|うご}きが{広|ひろ}がっている。", english: "In some municipalities, efforts are expanding to reconsider tree species while collaborating with local volunteers on upkeep." },
    ],
    translationEn:
      "As summer heat intensifies, urban street trees are attracting renewed attention. Shade cools pavement, and research also indicates greenery reduces mental fatigue. Still, maintenance burdens like fallen leaves and uplifted sidewalks cannot be overlooked. Several municipalities are rethinking tree species selection while partnering with local volunteers for upkeep.",
    vocabularyRefs: [
      { word: "街路樹", reading: "がいろじゅ", meaning: "street tree" },
      { word: "軽減", reading: "けいげん", meaning: "reduction; alleviation" },
      { word: "自治体", reading: "じちたい", meaning: "municipality; local government" },
    ],
    grammarRefs: ["～につれて", "～のみならず", "～わけにはいかない", "～と同時に"],
    questions: [
      {
        id: "read_n2_03_q1",
        prompt: "街路樹のメリットとして述べられていないものはどれか。",
        options: [
          { key: "a", label: "路面の温度を下げる", isCorrect: false },
          { key: "b", label: "心理的な疲労を軽減する", isCorrect: false },
          { key: "c", label: "落葉の清掃が一切不要になる", isCorrect: true },
        ],
        explanation: "Fallen-leaf cleanup is listed as a maintenance burden, not a benefit.",
      },
      {
        id: "read_n2_03_q2",
        prompt: "管理上の問題に対して、一部の自治体はどのように対応しているか。",
        options: [
          { key: "a", label: "樹種の見直しとボランティアとの連携を進めている", isCorrect: true },
          { key: "b", label: "都市の街路樹をすべて伐採している", isCorrect: false },
          { key: "c", label: "研究報告を禁止している", isCorrect: false },
        ],
        explanation: "Directly stated in sentence 4.",
      },
      {
        id: "read_n2_03_q3",
        prompt: "「無視するわけにはいかない」の意味に最も近いものはどれか。",
        options: [
          { key: "a", label: "無視することはできない", isCorrect: true },
          { key: "b", label: "無視した方が良い", isCorrect: false },
          { key: "c", label: "無視する必要はない", isCorrect: false },
        ],
        explanation: "～わけにはいかない expresses situational impossibility or duty not to do something.",
      },
    ],
    validationStatus: "draft_original",
  },

  // =========================================================================
  // N1 (3 passages)
  // =========================================================================
  {
    id: "read_n1_01",
    slug: "n1-silence-in-language",
    title: "語られないことの重み",
    titleFurigana: "{語|かた}られないことの{重|おも}み",
    jlptLevel: "N1",
    unitId: "n1_u20",
    textType: "essay",
    difficultyScore: 5.0,
    estimatedMinutes: 7,
    bodyPlain:
      "言語化の徹底が美徳とされる時代にあって、あえて言葉にしない選択は、ともすれば思考放棄や不誠実とみなされがちである。しかしながら、あらゆる感覚や揺らぎを過不足なく語ろうとすればするほど、本来こぼれ落ちるはずの陰影までもが平板な定義に押し込められてしまいかねない。表現とは、言い尽くすことのみによって成立するのではない。むしろ、どこで筆を止めるかという節度こそが、読み手に想像の余地を委ね、文章に奥行きを与えるにほかならないのである。",
    bodyFurigana:
      "{言語化|げんごか}の{徹底|てってい}が{美徳|びとく}とされる{時代|じだい}にあって、あえて{言葉|ことば}にしない{選択|せんたく}は、ともすれば{思考放棄|しこうほうき}や{不誠実|ふせいじつ}とみなされがちである。しかしながら、あらゆる{感覚|かんかく}や{揺|ゆ}らぎを{過不足|かふそく}なく{語|かた}ろうとすればするほど、{本来|ほんらい}こぼれ{落|お}ちるはずの{陰影|いんえい}までもが{平板|へいばん}な{定義|ていぎ}に{押|お}し{込|こ}められてしまいかねない。{表現|ひょうげん}とは、{言|い}い{尽|つ}くすことのみによって{成立|せいりつ}するのではない。むしろ、どこで{筆|ふで}を{止|と}めるかという{節度|せつど}こそが、{読|よ}み{手|て}に{想像|そうぞう}の{余地|よち}を{委|ゆだ}ね、{文章|ぶんしょう}に{奥行|おくゆ}きを{与|あた}えるにほかならないのである。",
    sentences: [
      { index: 1, japanese: "言語化の徹底が美徳とされる時代にあって、あえて言葉にしない選択は、ともすれば思考放棄や不誠実とみなされがちである。", furigana: "{言語化|げんごか}の{徹底|てってい}が{美徳|びとく}とされる{時代|じだい}にあって、あえて{言葉|ことば}にしない{選択|せんたく}は、ともすれば{思考放棄|しこうほうき}や{不誠実|ふせいじつ}とみなされがちである。", english: "In an era where exhaustive verbalization is hailed as a virtue, choosing to leave things unsaid tends to be misjudged as laziness or insincerity." },
      { index: 2, japanese: "しかしながら、あらゆる感覚や揺らぎを過不足なく語ろうとすればするほど、本来こぼれ落ちるはずの陰影までもが平板な定義に押し込められてしまいかねない。", furigana: "しかしながら、あらゆる{感覚|かんかく}や{揺|ゆ}らぎを{過不足|かふそく}なく{語|かた}ろうとすればするほど、{本来|ほんらい}こぼれ{落|お}ちるはずの{陰影|いんえい}までもが{平板|へいばん}な{定義|ていぎ}に{押|お}し{込|こ}められてしまいかねない。", english: "Yet the harder one tries to articulate every nuance without omission, the greater the risk of compressing subtle shadows into flat definitions." },
      { index: 3, japanese: "表現とは、言い尽くすことのみによって成立するのではない。", furigana: "{表現|ひょうげん}とは、{言|い}い{尽|つ}くすことのみによって{成立|せいりつ}するのではない。", english: "Expression does not exist solely through saying everything exhaustively." },
      { index: 4, japanese: "むしろ、どこで筆を止めるかという節度こそが、読み手に想像の余地を委ね、文章に奥行きを与えるにほかならないのである。", furigana: "むしろ、どこで{筆|ふで}を{止|と}めるかという{節度|せつど}こそが、{読|よ}み{手|て}に{想像|そうぞう}の{余地|よち}を{委|ゆだ}ね、{文章|ぶんしょう}に{奥行|おくゆ}きを{与|あた}えるにほかならないのである。", english: "Rather, restraint—knowing where to stop the pen—is precisely what entrusts room for imagination to the reader and gives prose its depth." },
    ],
    translationEn:
      "In an age that treats total articulation as a virtue, leaving things unsaid is easily dismissed as giving up on thought or lacking sincerity. Yet the more exhaustively we try to explain every subtle feeling, the more we risk flattening delicate nuance into rigid definitions. Expression does not rely on saying everything; rather, the restraint of knowing where to stop leaves room for the reader's imagination and creates genuine depth.",
    vocabularyRefs: [
      { word: "言語化", reading: "げんごか", meaning: "verbalization" },
      { word: "過不足なく", reading: "かふそくなく", meaning: "neither too much nor too little" },
      { word: "節度", reading: "せつど", meaning: "moderation; restraint" },
      { word: "委ねる", reading: "ゆだねる", meaning: "to entrust" },
    ],
    grammarRefs: ["～にあって", "ともすれば", "～かねない", "～にほかならない"],
    questions: [
      {
        id: "read_n1_01_q1",
        prompt: "筆者は「あらゆる感覚を過不足なく語ろうとすること」にどのような危険があると述べているか。",
        options: [
          { key: "a", label: "本来の陰影が平板な定義に押し込められる恐れがある", isCorrect: true },
          { key: "b", label: "読み手の語彙力が低下する恐れがある", isCorrect: false },
          { key: "c", label: "文章が短すぎて意味が伝わらない恐れがある", isCorrect: false },
        ],
        explanation: "Sentence 2 explicitly warns against flattening nuance into definitions.",
      },
      {
        id: "read_n1_01_q2",
        prompt: "文章に奥行きを与える要因として筆者が強調しているものは何か。",
        options: [
          { key: "a", label: "どこで筆を止めるかという節度", isCorrect: true },
          { key: "b", label: "専門用語の多さ", isCorrect: false },
          { key: "c", label: "徹底的な説明の繰り返し", isCorrect: false },
        ],
        explanation: "どこで筆を止めるかという節度こそが highlights restraint as the key.",
      },
      {
        id: "read_n1_01_q3",
        prompt: "「～にほかならない」が果たす役割として適切なものはどれか。",
        options: [
          { key: "a", label: "それがまさに本質的な理由であることを強調する", isCorrect: true },
          { key: "b", label: "可能性を完全に否定する", isCorrect: false },
          { key: "c", label: "単なる例の一つとして軽く挙げる", isCorrect: false },
        ],
        explanation: "～にほかならない means 'is nothing other than / precisely'.",
      },
    ],
    validationStatus: "draft_original",
  },
  {
    id: "read_n1_02",
    slug: "n1-data-and-judgment",
    title: "指標の独り歩きを戒める",
    titleFurigana: "{指標|しひょう}の{独|ひと}り{歩|ある}きを{戒|いまし}める",
    jlptLevel: "N1",
    unitId: "n1_u21",
    textType: "editorial",
    difficultyScore: 5.2,
    estimatedMinutes: 7,
    bodyPlain:
      "客観的な数値指標は、組織の現状を可視化するうえで欠くことのできない羅針盤である。とはいえ、指標があくまで現実の一断面を切り取った近似にすぎないという自覚を欠いたまま運用すれば、手段であったはずの数値がいつしか自己目的化してしまう。目標値の達成のみに躍起になるあまり、測定しにくい信頼関係や長期的な品質が軽視されるようでは本末転倒である。数字の説得力に盲従するのではなく、何を測れずにいるのかを絶えず問い直す姿勢こそが問われている。",
    bodyFurigana:
      "{客観的|きゃっかんてき}な{数値指標|すうちしひょう}は、{組織|そしき}の{現状|げんじょう}を{可視化|かしか}するうえで{欠|か}くことのできない{羅針盤|らしんばん}である。とはいえ、{指標|しひょう}があくまで{現実|げんじつ}の{一断面|いちだんめん}を{切|き}り{取|と}った{近似|きんじ}にすぎないという{自覚|じかく}を{欠|か}いたまま{運用|うんよう}すれば、{手段|しゅだん}であったはずの{数値|すうち}がいつしか{自己目的化|じこもくてきか}してしまう。{目標値|もくひょうち}の{達成|たっせい}のみに{躍起|やっき}になるあまり、{測定|そくてい}しにくい{信頼関係|しんらいかんけい}や{長期的|ちょうきてき}な{品質|ひんしつ}が{軽視|けいし}されるようでは{本末転倒|ほんまつてんとう}である。{数字|すうじ}の{説得力|せっとくりょく}に{盲従|もうじゅう}するのではなく、{何|なに}を{測|はか}れずにいるのかを{絶|た}えず{問|と}い{直|なお}す{姿勢|しせい}こそが{問|と}われている。",
    sentences: [
      { index: 1, japanese: "客観的な数値指標は、組織の現状を可視化するうえで欠くことのできない羅針盤である。", furigana: "{客観的|きゃっかんてき}な{数値指標|すうちしひょう}は、{組織|そしき}の{現状|げんじょう}を{可視化|かしか}するうえで{欠|か}くことのできない{羅針盤|らしんばん}である。", english: "Objective numerical metrics are an indispensable compass for visualizing an organization's current state." },
      { index: 2, japanese: "とはいえ、指標があくまで現実の一断面を切り取った近似にすぎないという自覚を欠いたまま運用すれば、手段であったはずの数値がいつしか自己目的化してしまう。", furigana: "とはいえ、{指標|しひょう}があくまで{現実|げんじつ}の{一断面|いちだんめん}を{切|き}り{取|と}った{近似|きんじ}にすぎないという{自覚|じかく}を{欠|か}いたまま{運用|うんよう}すれば、{手段|しゅだん}であったはずの{数値|すうち}がいつしか{自己目的化|じこもくてきか}してしまう。", english: "Nevertheless, if used without realizing a metric is merely an approximation of one slice of reality, what should be a means eventually becomes an end in itself." },
      { index: 3, japanese: "目標値の達成のみに躍起になるあまり、測定しにくい信頼関係や長期的な品質が軽視されるようでは本末転倒である。", furigana: "{目標値|もくひょうち}の{達成|たっせい}のみに{躍起|やっき}になるあまり、{測定|そくてい}しにくい{信頼関係|しんらいかんけい}や{長期的|ちょうきてき}な{品質|ひんしつ}が{軽視|けいし}されるようでは{本末転倒|ほんまつてんとう}である。", english: "Getting so frantic over hitting target numbers that hard-to-measure trust and long-term quality are neglected puts the cart before the horse." },
      { index: 4, japanese: "数字の説得力に盲従するのではなく、何を測れずにいるのかを絶えず問い直す姿勢こそが問われている。", furigana: "{数字|すうじ}の{説得力|せっとくりょく}に{盲従|もうじゅう}するのではなく、{何|なに}を{測|はか}れずにいるのかを{絶|た}えず{問|と}い{直|なお}す{姿勢|しせい}こそが{問|と}われている。", english: "Rather than blindly obeying the persuasiveness of numbers, what is demanded is a habit of constantly asking what remains unmeasured." },
    ],
    translationEn:
      "Objective metrics are an essential compass for making organizational reality visible. Still, forgetting that metrics are only approximations of a single cross-section turns means into ends in themselves. Obsessing over targets while neglecting hard-to-measure trust and long-term quality reverses true priorities. Instead of bowing blindly to numbers, we must keep asking what lies beyond measurement.",
    vocabularyRefs: [
      { word: "羅針盤", reading: "らしんばん", meaning: "compass" },
      { word: "近似", reading: "きんじ", meaning: "approximation" },
      { word: "本末転倒", reading: "ほんまつてんとう", meaning: "putting the cart before the horse" },
      { word: "盲従", reading: "もうじゅう", meaning: "blind obedience" },
    ],
    grammarRefs: ["～うえで", "とはいえ", "～にすぎない", "～あまり", "～ようでは"],
    questions: [
      {
        id: "read_n1_02_q1",
        prompt: "筆者が「本末転倒」と批判しているのはどのような状況か。",
        options: [
          { key: "a", label: "数値達成に追われ、信頼関係や長期的品質が軽視されること", isCorrect: true },
          { key: "b", label: "組織の現状をデータで把握しようとすること", isCorrect: false },
          { key: "c", label: "新しい指標を毎年少しずつ改善すること", isCorrect: false },
        ],
        explanation: "Directly stated in sentence 3.",
      },
      {
        id: "read_n1_02_q2",
        prompt: "数値指標の性質について、筆者はどう捉えているか。",
        options: [
          { key: "a", label: "有用だが、現実の一断面を切り取った近似にすぎない", isCorrect: true },
          { key: "b", label: "現実のすべてを完全に反映している", isCorrect: false },
          { key: "c", label: "最初から全く役に立たない", isCorrect: false },
        ],
        explanation: "Sentences 1 and 2 balance usefulness with approximation.",
      },
      {
        id: "read_n1_02_q3",
        prompt: "筆者が最も大切だと考えている姿勢はどれか。",
        options: [
          { key: "a", label: "何を測れずにいるのかを絶えず問い直すこと", isCorrect: true },
          { key: "b", label: "数値の目標だけを二倍に引き上げること", isCorrect: false },
          { key: "c", label: "すべての指標を直感に置き換えること", isCorrect: false },
        ],
        explanation: "Matches the conclusion in sentence 4.",
      },
    ],
    validationStatus: "draft_original",
  },
  {
    id: "read_n1_03",
    slug: "n1-craft-and-repetition",
    title: "反復のうちに宿る変化",
    titleFurigana: "{反復|はんぷく}のうちに{宿|やど}る{変化|へんか}",
    jlptLevel: "N1",
    unitId: "n1_u22",
    textType: "essay",
    difficultyScore: 5.3,
    estimatedMinutes: 7,
    bodyPlain:
      "同じ手順を幾度となく繰り返す営みは、外見上は単調な停滞に映りやすい。ところが、熟練を要する技の世界にあっては、完全な反復などそもそも存在しないと言われる。昨日の自分と今日の自分とでは、わずかな疲労の具合や周囲の空気、さらには見据えている課題の輪郭さえ異なっており、その微細な差異と向き合ってこそ技術は研ぎ澄まされる。革新を急ぐあまり基礎の反復を古びた慣習として切り捨ててしまえば、やがて応用を支える土台そのものが痩せ細らざるを得ない。",
    bodyFurigana:
      "{同|おな}じ{手順|てじゅん}を{幾度|いくど}となく{繰|く}り{返|かえ}す{営|いとな}みは、{外見上|がいけんじょう}は{単調|たんちょう}な{停滞|ていたい}に{映|うつ}りやすい。ところが、{熟練|じゅくれん}を{要|よう}する{技|わざ}の{世界|せかい}にあっては、{完全|かんぜん}な{反復|はんぷく}などそもそも{存在|そんざい}しないと{言|い}われる。{昨日|きのう}の{自分|じぶん}と{今日|きょう}の{自分|じぶん}とでは、わずかな{疲労|ひろう}の{具合|ぐあい}や{周囲|しゅうい}の{空気|くうき}、さらには{見据|みす}えている{課題|かだい}の{輪郭|りんかく}さえ{異|こと}なっており、その{微細|びさい}な{差異|さい}と{向|む}き{合|あ}ってこそ{技術|ぎじゅつ}は{研|と}ぎ{澄|す}まされる。{革新|かくしん}を{急|いそ}ぐあまり{基礎|きそ}の{反復|はんぷく}を{古|ふる}びた{慣習|かんしゅう}として{切|き}り{捨|す}ててしまえば、やがて{応用|おうよう}を{支|ささ}える{土台|どだい}そのものが{痩|や}せ{細|ほそ}らざるを{得|え}ない。",
    sentences: [
      { index: 1, japanese: "同じ手順を幾度となく繰り返す営みは、外見上は単調な停滞に映りやすい。", furigana: "{同|おな}じ{手順|てじゅん}を{幾度|いくど}となく{繰|く}り{返|かえ}す{営|いとな}みは、{外見上|がいけんじょう}は{単調|たんちょう}な{停滞|ていたい}に{映|うつ}りやすい。", english: "Repeating the same steps over and over easily looks like monotonous stagnation from the outside." },
      { index: 2, japanese: "ところが、熟練を要する技の世界にあっては、完全な反復などそもそも存在しないと言われる。", furigana: "ところが、{熟練|じゅくれん}を{要|よう}する{技|わざ}の{世界|せかい}にあっては、{完全|かんぜん}な{反復|はんぷく}などそもそも{存在|そんざい}しないと{言|い}われる。", english: "Yet in the realm of skilled craft, it is said that identical repetition does not even exist." },
      { index: 3, japanese: "昨日の自分と今日の自分とでは、わずかな疲労の具合や周囲の空気、さらには見据えている課題の輪郭さえ異なっており、その微細な差異と向き合ってこそ技術は研ぎ澄まされる。", furigana: "{昨日|きのう}の{自分|じぶん}と{今日|きょう}の{自分|じぶん}とでは、わずかな{疲労|ひろう}の{具合|ぐあい}や{周囲|しゅうい}の{空気|くうき}、さらには{見据|みす}えている{課題|かだい}の{輪郭|りんかく}さえ{異|こと}なっており、その{微細|びさい}な{差異|さい}と{向|む}き{合|あ}ってこそ{技術|ぎじゅつ}は{研|と}ぎ{澄|す}まされる。", english: "Between yesterday's self and today's, fatigue, atmosphere, and even the outline of the problem differ slightly—and only by confronting those tiny differences is skill honed." },
      { index: 4, japanese: "革新を急ぐあまり基礎の反復を古びた慣習として切り捨ててしまえば、やがて応用を支える土台そのものが痩せ細らざるを得ない。", furigana: "{革新|かくしん}を{急|いそ}ぐあまり{基礎|きそ}の{反復|はんぷく}を{古|ふる}びた{慣習|かんしゅう}として{切|き}り{捨|す}ててしまえば、やがて{応用|おうよう}を{支|ささ}える{土台|どだい}そのものが{痩|や}せ{細|ほそ}らざるを{得|え}ない。", english: "If in rushing toward innovation one discards foundational repetition as an outdated habit, the very foundation supporting advanced application will inevitably wither." },
    ],
    translationEn:
      "Repeating the same steps endlessly easily looks like monotonous stagnation from afar. Yet in skilled crafts, identical repetition is said not to exist at all. Yesterday's self and today's differ slightly in fatigue, surroundings, and focus—and confronting those subtle differences sharpens skill. If we rush for innovation and discard foundational practice as outdated, the base supporting creative application inevitably erodes.",
    vocabularyRefs: [
      { word: "停滞", reading: "ていたい", meaning: "stagnation" },
      { word: "微細", reading: "びさい", meaning: "minute; subtle" },
      { word: "研ぎ澄ます", reading: "とぎすます", meaning: "to hone; sharpen" },
      { word: "痩せ細る", reading: "やせほそる", meaning: "to grow thin; wither" },
    ],
    grammarRefs: ["～となく", "～にあっては", "～てこそ", "～ざるを得ない"],
    questions: [
      {
        id: "read_n1_03_q1",
        prompt: "筆者が「完全な反復など存在しない」と述べる根拠は何か。",
        options: [
          { key: "a", label: "疲労や周囲の空気、課題の見え方が日々微妙に異なるから", isCorrect: true },
          { key: "b", label: "道具が毎回壊れてしまうから", isCorrect: false },
          { key: "c", label: "誰もが手順をすぐ忘れてしまうから", isCorrect: false },
        ],
        explanation: "Sentence 3 explains the daily shifts in condition, environment, and focus.",
      },
      {
        id: "read_n1_03_q2",
        prompt: "基礎の反復を切り捨てた場合、どうなると予測されているか。",
        options: [
          { key: "a", label: "応用を支える土台が痩せ細ってしまう", isCorrect: true },
          { key: "b", label: "革新が永遠に安定する", isCorrect: false },
          { key: "c", label: "熟練が一切不要になる", isCorrect: false },
        ],
        explanation: "応用を支える土台そのものが痩せ細らざるを得ない.",
      },
      {
        id: "read_n1_03_q3",
        prompt: "この文章全体の主題に最も合うものはどれか。",
        options: [
          { key: "a", label: "単調に見える基礎の反復こそが、繊細な差異を通じて技と応用力を育てる", isCorrect: true },
          { key: "b", label: "基礎練習を省いて最初から応用だけに集中すべきだ", isCorrect: false },
          { key: "c", label: "すべての仕事は変化を避けて同じ結果だけを保つべきだ", isCorrect: false },
        ],
        explanation: "Summarizes the central thesis clearly.",
      },
    ],
    validationStatus: "draft_original",
  },
];
