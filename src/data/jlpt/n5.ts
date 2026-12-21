import type { JlptLevelData } from "./types";

export const n5Data: JlptLevelData = {
  level: "n5",
  code: "N5",
  stageTitle: "First Live — Foundations & Core Traps",
  jpSubtitle: "初ライブ · 基礎の落とし穴",
  description:
    "Written JLPT N5 foundations built around the high-frequency traps that trip beginners: irregular calendar kanji, counter sound shifts, directional verb pairs, core particle contrasts, and fast reading scans. 100% written focus — kanji, vocabulary, grammar, reading comprehension, and star-order sentence building.",
  focusSummary:
    "37 core written study items (12 kanji traps, 12 vocabulary & counter traps, 10 grammar traps, 3 reading passages) plus 10 written drills including star-order sentence puzzles.",
  totalStudyItems: 37,
  kanjiTraps: [
    {
      id: "n5-k01",
      target: "{一昨日|おととい}",
      reading: "おととい",
      meaning: "day before yesterday",
      category: "irregular-reading",
      trapWarning:
        "Never read this piece-by-piece as ichisakujitsu in everyday N5 questions. The three kanji fuse into a single native reading: おととい.",
      mnemonic:
        "Think 'OH-TO-TOY': two days ago you left your favorite toy pick at the studio.",
      examples: [
        {
          jp: "{一昨日|おととい}、{学校|がっこう}の あとで スタジオへ {行|い}きました。",
          en: "The day before yesterday, I went to the studio after school.",
          note: "Standard everyday reading おととい appears on N5 kanji and grammar sheets.",
        },
        {
          jp: "{一昨日|おととい}から ずっと {雨|あめ}が {降|ふ}っています。",
          en: "It has been raining nonstop since the day before yesterday.",
        },
      ],
    },
    {
      id: "n5-k02",
      target: "{明後日|あさって}",
      reading: "あさって",
      meaning: "day after tomorrow",
      category: "irregular-reading",
      trapWarning:
        "Learners confuse this with あした (tomorrow, 明日) or try to sound out myōgonichi. Remember that adding 後 shifts the reading to あさって.",
      mnemonic:
        "Tomorrow is あした, and one step past it jumps to a double-T stop: あさって!",
      examples: [
        {
          jp: "{明後日|あさって}、{新|あたら}しい {曲|きょく}の {練習|れんしゅう}が あります。",
          en: "The day after tomorrow, we have practice for a new song.",
        },
        {
          jp: "{明後日|あさって}は {日曜日|にちようび}ですから、{学校|がっこう}は {休|やす}みです。",
          en: "Since the day after tomorrow is Sunday, there is no school.",
        },
      ],
    },
    {
      id: "n5-k03",
      target: "{今日|きょう} vs {今|いま} + {一日|いちにち}",
      reading: "きょう / いま / いちにち",
      meaning: "today vs now + one full day",
      category: "counter",
      trapWarning:
        "The kanji 今 changes completely in compounds: standalone 今 is いま, inside 今日 it fuses into きょう, and 一日 means a full day's duration (いちにち) rather than the 1st of the month.",
      mnemonic:
        "Today (今日) is a single fused syllable: きょう. Now (今) stands alone as いま. A whole day (一日) counts one day: いちにち.",
      examples: [
        {
          jp: "{今日|きょう}は {一日|いちにち}ずっと {歌詞|かし}を {書|か}いていました。",
          en: "Today, I was writing lyrics all day long.",
          note: "Here 一日 means the duration 'all day / one full day' (いちにち).",
        },
        {
          jp: "{今|いま}、スタジオの {前|まえ}で ともりさんを {待|ま}っています。",
          en: "I am waiting for Tomori-san in front of the studio right now.",
        },
      ],
    },
    {
      id: "n5-k04",
      target: "{二十日|はつか}",
      reading: "はつか",
      meaning: "the 20th day / twenty days",
      category: "irregular-reading",
      trapWarning:
        "Do NOT pick nijūnichi! On the JLPT N5, 二十日 is almost always tested as はつか — and watch out for its lookalike trap 二十歳 (はたち, 20 years old).",
      mnemonic:
        "はつ-か = calendar day 20 (か for day). はた-ち = age 20 (ち for years).",
      examples: [
        {
          jp: "{初|はじ}めての ライブは {五月|ごがつ}の {二十日|はつか}です。",
          en: "Our first live show is on May 20th.",
        },
        {
          jp: "{日本|にほん}の {旅行|りょこう}は {二十日|はつか}かん でした。",
          en: "The trip to Japan lasted twenty days.",
        },
      ],
    },
    {
      id: "n5-k05",
      target: "{一日|ついたち}",
      reading: "ついたち",
      meaning: "the 1st day of the month",
      category: "counter",
      trapWarning:
        "一日 has TWO completely different N5 readings: ついたち for the 1st date on a calendar, and いちにち for a duration of one day. Always read the surrounding sentence first!",
      mnemonic:
        "ついたち comes from 月立ち (tsuki-tachi: 'the moon rises') — the very first day of a new month.",
      examples: [
        {
          jp: "{毎月|まいつき}の {一日|ついたち}に ライブハウスの {予約|よやく}を します。",
          en: "We book the live house on the 1st of every month.",
          note: "Look for 月 (month) or の before 一日 — that signals ついたち!",
        },
        {
          jp: "{試験|しけん}まで {一日|いちにち}しか ありません。",
          en: "There is only one day left until the exam.",
          note: "No month marker + しか signals duration: いちにち.",
        },
      ],
    },
    {
      id: "n5-k06",
      target: "{四日|よっか}・{八日|ようか}",
      reading: "よっか / ようか",
      meaning: "the 4th / 4 days vs the 8th / 8 days",
      category: "counter",
      trapWarning:
        "The single most common N5 date trap: よっか (4th) uses a short crisp stop (small っ), while ようか (8th) stretches into a long vowel (う). Misreading one hiragana costs the entire question.",
      mnemonic:
        "4 (よっか) has a sharp double-K beat; 8 (ようか) is a wide open figure-8 vowel: yo-u-ka.",
      examples: [
        {
          jp: "{四月|しがつ} {四日|よっか}に {新|あたら}しい ギターが {届|とど}きます。",
          en: "A new guitar will arrive on April 4th.",
        },
        {
          jp: "{来月|らいげつ}の {八日|ようか}に ミーティングを しましょう。",
          en: "Let's have a meeting on the 8th of next month.",
        },
      ],
    },
    {
      id: "n5-k07",
      target: "{大人|おとな}",
      reading: "おとな",
      meaning: "adult",
      category: "ateji",
      trapWarning:
        "This is ateji (a reading assigned to the whole word for meaning, not sound). Never guess daijin or taijin on N5 ticket-price notices.",
      mnemonic:
        "Think of ticket boards at RiNG: 大人 (おとな) = adult ticket, 子供 (こども) = child ticket.",
      examples: [
        {
          jp: "チケットは {大人|おとな}が {二千円|にせんえん}、{学生|がくせい}が {千円|せんえん}です。",
          en: "Tickets are 2,000 yen for adults and 1,000 yen for students.",
        },
        {
          jp: "あの {人|ひと}は {見|み}た {目|め}より {大人|おとな}です。",
          en: "That person is more mature than they look.",
        },
      ],
    },
    {
      id: "n5-k08",
      target: "{上手|じょうず} / {下手|へた}",
      reading: "じょうず / へた",
      meaning: "skilled / unskilled",
      category: "irregular-reading",
      trapWarning:
        "Neither word uses the standard reading て for 手! 上手 is read じょうず (upper hand = skilled) and 下手 is read へた (lower hand = clumsy).",
      mnemonic:
        "Imagine holding the pick smoothly above the strings (じょうず) vs dropping it low under the amp (へた).",
      examples: [
        {
          jp: "らぁなさんは ギターを {弾|ひ}くのが とても {上手|じょうず}です。",
          en: "Rāna-san is very good at playing the guitar.",
        },
        {
          jp: "わたしは {歌|うた}うのが まだ {下手|へた}ですが、{毎日|まいにち} {練習|れんしゅう}しています。",
          en: "I am still bad at singing, but I practice every day.",
        },
      ],
    },
    {
      id: "n5-k09",
      target: "見 vs 貝 vs 買",
      reading: "み(る) / かい / か(う)",
      meaning: "see vs shell vs buy",
      category: "lookalike",
      trapWarning:
        "All three share a box with legs underneath! Look at the bottom strokes and top cap: 見 has sweeping legs (目 + 儿), 貝 has two tiny feet (shell), and 買 puts a net (罒) on top of 貝.",
      lookalike: "見 (see) · 貝 (shell) · 買 (buy)",
      mnemonic:
        "Eyes with walking legs go SEE (見). A little shell stands on two feet (貝). Catch a shell in a net to BUY it (買).",
      examples: [
        {
          jp: "{海|うみ}の {近|ちか}くで {小|ちい}さい {貝|かい}を {見|み}つけました。",
          en: "I found a small shell near the sea.",
        },
        {
          jp: "{帰|かえ}りに {楽器|がっき}やで ピックを {買|か}いました。",
          en: "On the way home, I bought a pick at the music shop.",
        },
      ],
    },
    {
      id: "n5-k10",
      target: "犬 vs 太",
      reading: "いぬ / ふと(い)",
      meaning: "dog vs thick / fat",
      category: "lookalike",
      trapWarning:
        "Both take 大 (big) plus a single dot! Dot in the upper-right = 犬 (dog). Dot underneath = 太 (thick/fat).",
      lookalike: "犬 (dog) · 太 (thick)",
      mnemonic:
        "A dog's ear sticks up on the top-right (犬). A big belly sits low in the middle (太).",
      examples: [
        {
          jp: "{公園|こうえん}で かわいい {犬|いぬ}と {遊|あそ}びました。",
          en: "I played with a cute dog in the park.",
        },
        {
          jp: "この ペンは {少|すこ}し {太|ふと}いですから、{細|ほそ}いのが ほしいです。",
          en: "This pen is a little thick, so I want a thin one.",
        },
      ],
    },
    {
      id: "n5-k11",
      target: "土 vs 士",
      reading: "つち (ど) / し",
      meaning: "soil / Saturday vs samurai / specialist",
      category: "lookalike",
      trapWarning:
        "Only the stroke lengths tell them apart: in 土 (soil/earth), the bottom horizontal line is longer; in 士 (warrior/specialist), the top line is longer.",
      lookalike: "土 (bottom longer) · 士 (top longer)",
      mnemonic:
        "The ground (土) sits wide at the bottom. A samurai's wide shoulders (士) sit broad at the top.",
      examples: [
        {
          jp: "{土曜日|どようび}の {午後|ごご}は みんなで スタジオに {集|あつ}まります。",
          en: "On Saturday afternoon, everyone gathers at the studio.",
        },
        {
          jp: "{雨|あめ}の あとは {土|つち}の においが します。",
          en: "After the rain, there is the smell of earth.",
        },
      ],
    },
    {
      id: "n5-k12",
      target: "休 vs 体",
      reading: "やす(む) / からだ",
      meaning: "rest vs body",
      category: "lookalike",
      trapWarning:
        "Both start with the person radical (亻). Check the right side: 木 (tree) makes 休 (rest), while 本 (origin/root, one extra bottom line) makes 体 (body).",
      lookalike: "休 (亻 + 木) · 体 (亻 + 本)",
      mnemonic:
        "A person leaning against a TREE takes a rest (休). One extra line gives the person a root — their BODY (体).",
      examples: [
        {
          jp: "{体|からだ}が {疲|つか}れたので、{今日|きょう}は {早|はや}く {休|やす}みます。",
          en: "Because my body is tired, I will rest early today.",
        },
        {
          jp: "{昼|ひる}{休|やす}みに ノートを {見|み}ていました。",
          en: "During lunch break, I was looking at my notebook.",
        },
      ],
    },
  ],
  vocabTraps: [
    {
      id: "n5-v01",
      term: "〜{本|ほん}",
      reading: "ほん / ぽん / ぼん",
      meaning: "counter for long cylindrical objects",
      pairOrGroup: "counter",
      trapWarning:
        "The consonant flips with the number! Memorize the exact N5 set: 1 いっぽん, 2 にほん, 3 さんぼん, 4 よんほん, 5 ごほん, 6 ろっぽん, 7 ななほん, 8 はっぽん, 9 きゅうほん, 10 じゅっぽん, and '?' なんぼん.",
      contrast: "1・6・8・10 -> ぽん (p) | 3・なん -> ぼん (b) | 2・4・5・7・9 -> ほん (h)",
      examples: [
        {
          jp: "ドラムの スティックを {三本|さんぼん} {持|も}って {来|き}ました。",
          en: "I brought three drumsticks.",
          note: "3 always triggers rendaku: さんぼん (NOT さんほん).",
        },
        {
          jp: "ペンが {何本|なんぼん} ありますか。—— {六本|ろっぽん} あります。",
          en: "How many pens are there? — There are six.",
        },
      ],
    },
    {
      id: "n5-v02",
      term: "〜{百|ひゃく}",
      reading: "ひゃく / びゃく / ぴゃく",
      meaning: "counter for hundreds",
      pairOrGroup: "counter",
      trapWarning:
        "Only three numbers mutate — and JLPT price questions love all three: 300 さんびゃく, 600 ろっぴゃく, 800 はっぴゃく. Never read them with plain ひゃく!",
      contrast: "300 さんびゃく | 600 ろっぴゃく | 800 はっぴゃく",
      examples: [
        {
          jp: "スタジオの {水|みず}は {一|ひと}つ {三百|さんびゃく}{円|えん}です。",
          en: "A bottle of water at the studio is 300 yen.",
        },
        {
          jp: "ピックを {買|か}って、ぜんぶで {八百|はっぴゃく}{円|えん}でした。",
          en: "I bought picks, and it was 800 yen in total.",
        },
      ],
    },
    {
      id: "n5-v03",
      term: "〜{人|にん}",
      reading: "ひとり / ふたり / にん",
      meaning: "counter for people",
      pairOrGroup: "counter",
      trapWarning:
        "Do NOT say ichinin, ninin, or shinin (which sounds like 'dead person'!). One person is ひとり, two is ふたり, three is さんにん, and four is ALWAYS よにん.",
      contrast: "1 ひとり · 2 ふたり · 3 さんにん · 4 よにん (NOT しにん) · ? なんにん",
      examples: [
        {
          jp: "バンドの メンバーは ぜんぶで {五人|ごにん}です。",
          en: "There are five members in the band in total.",
        },
        {
          jp: "{今日|きょう}は {四人|よにん}で {練習|れんしゅう}しました。",
          en: "Today, four of us practiced together.",
        },
      ],
    },
    {
      id: "n5-v04",
      term: "〜つ",
      reading: "ひとつ 〜 とお",
      meaning: "general native counter (1 to 10)",
      pairOrGroup: "counter",
      trapWarning:
        "These native counters stop at 10 (とお); from 11 onward switch to plain numbers. Watch the small っ on 3 (みっつ), 4 (よっつ), 6 (むっつ), 8 (やっつ) and long vowel on 10 (とお).",
      contrast: "1 ひとつ · 2 ふたつ · 3 みっつ · 4 よっつ · 5 いつつ · 6 むっつ · 7 ななつ · 8 やっつ · 9 ここのつ · 10 とお",
      examples: [
        {
          jp: "リンゴを {四つ|よっつ} と ミカンを {八つ|やっつ} {買|か}いました。",
          en: "I bought four apples and eight mandarin oranges.",
        },
        {
          jp: "{机|つくえ}の {上|うえ}に {石|いし}が いくつ ありますか。",
          en: "How many stones are on the desk?",
        },
      ],
    },
    {
      id: "n5-v05",
      term: "{借|か}りる vs {貸|か}す",
      reading: "かりる / かす",
      meaning: "to borrow vs to lend",
      pairOrGroup: "pair",
      trapWarning:
        "Both share the sound か and show up in opposite directions! Track the particle on the other person: から (or に) with 借りる means 'borrow FROM', while に with 貸す means 'lend TO'.",
      contrast: "Aは Bに/から Cを 借りる (A borrows C from B) | Aは Bに Cを 貸す (A lends C to B)",
      examples: [
        {
          jp: "ともりさんは あのんさんに ノートを {借|か}りました。",
          en: "Tomori-san borrowed a notebook from Anon-san.",
        },
        {
          jp: "わたしの ペンを {貸|か}しましょうか。",
          en: "Shall I lend you my pen?",
        },
      ],
    },
    {
      id: "n5-v06",
      term: "{教|おし}える vs {習|なら}う",
      reading: "おしえる / ならう",
      meaning: "to teach / tell vs to learn",
      pairOrGroup: "pair",
      trapWarning:
        "Direction flips just like borrow/lend: おしえる gives knowledge outward (teach/tell someone an address or song), while ならう receives instruction from someone (learn from a teacher).",
      contrast: "Aは Bに Cを 教える (A teaches C to B) | Aは Bに/から Cを 習う (A learns C from B)",
      examples: [
        {
          jp: "そよさんに {新|あたら}しい コードを {習|なら}いました。",
          en: "I learned a new chord from Soyo-san.",
        },
        {
          jp: "すみません、{駅|えき}の {場所|ばしょ}を {教|おし}えてください。",
          en: "Excuse me, please tell me where the station is.",
        },
      ],
    },
    {
      id: "n5-v07",
      term: "{着|き}る / はく / かぶる",
      reading: "きる / はく / かぶる",
      meaning: "to wear (by body zone)",
      pairOrGroup: "verb-usage",
      trapWarning:
        "Japanese splits 'to wear' by body part! Never say *くつをきる* or *シャツをはく* — JLPT vocab drills specifically test which garment matches which verb.",
      contrast: "着る: tops/coats/dresses | はく: pants/skirts/shoes/socks | かぶる: hats/caps",
      examples: [
        {
          jp: "{今日|きょう}は {青|あお}い シャツを {着|き}て、{黒|くろ}い くつを はきます。",
          en: "Today I will wear a blue shirt and put on black shoes.",
        },
        {
          jp: "{外|そと}は {寒|さむ}いですから、ぼうしを かぶりましょう。",
          en: "It is cold outside, so let's put on a hat.",
        },
      ],
    },
    {
      id: "n5-v08",
      term: "まだ〜ていません",
      reading: "まだ〜ていません",
      meaning: "have not done ... yet",
      pairOrGroup: "adverb",
      trapWarning:
        "The classic N5 textbook trap! To answer もう〜ましたか with 'no, not yet', use まだ〜ていません (ongoing non-completion), NOT *まだ〜ませんでした*!",
      contrast: "もう V-ましたか？ -> いいえ、まだ V-ていません。(NOT まだ V-ませんでした)",
      examples: [
        {
          jp: "もう {歌詞|かし}を {書|か}きましたか。—— いいえ、まだ {書|か}いていません。",
          en: "Did you write the lyrics yet? — No, I haven't written them yet.",
        },
        {
          jp: "たきさんは まだ スタジオに {来|き}ていません。",
          en: "Taki-san hasn't arrived at the studio yet.",
        },
      ],
    },
    {
      id: "n5-v09",
      term: "ぜんぜん / あまり + negative",
      reading: "ぜんぜん / あまり",
      meaning: "not at all / not very (requires negative)",
      pairOrGroup: "adverb",
      trapWarning:
        "On JLPT N5, both ぜんぜん and あまり MUST pair with a negative predicate (ない / ません / じゃない / くない). Choosing a positive ending is an automatic wrong answer.",
      contrast: "ぜんぜん + negative (0%) | あまり + negative (~20%)",
      examples: [
        {
          jp: "{今日|きょう}の {練習|れんしゅう}は あまり {難|むずか}しくなかったです。",
          en: "Today's practice was not very difficult.",
        },
        {
          jp: "{昨日|きのう}は ぜんぜん {寝|ね}ませんでした。",
          en: "I didn't sleep at all yesterday.",
        },
      ],
    },
    {
      id: "n5-v10",
      term: "もうすぐ vs さっき",
      reading: "もうすぐ / さっき",
      meaning: "very soon vs just a moment ago",
      pairOrGroup: "adverb",
      trapWarning:
        "Time-direction trap: もうすぐ points forward to something about to happen (non-past verb), while さっき points backward to a recent finished event (past verb 〜た/〜ました).",
      contrast: "もうすぐ + non-past (soon) | さっき + past (a moment ago)",
      examples: [
        {
          jp: "もうすぐ ライブが {始|はじ}まりますから、{準備|じゅんび}してください。",
          en: "The live show is starting very soon, so please get ready.",
        },
        {
          jp: "さっき、あのんさんから メールが {来|き}ました。",
          en: "An email arrived from Anon-san just a moment ago.",
        },
      ],
    },
    {
      id: "n5-v11",
      term: "ちょうど",
      reading: "ちょうど",
      meaning: "exactly / just right",
      pairOrGroup: "adverb",
      trapWarning:
        "ちょうど highlights precision in time, money, or fit — unlike もうすぐ ('almost') or だいたい ('roughly'). Reading drills use it to signal an exact boundary.",
      contrast: "ちょうど (exact) vs だいたい (approximately) vs もうすぐ (almost soon)",
      examples: [
        {
          jp: "ちょうど {五時|ごじ}に リハーサルが {終|お}わりました。",
          en: "Rehearsal ended at exactly 5:00.",
        },
        {
          jp: "この サイズが ちょうど いいです。",
          en: "This size is just right.",
        },
      ],
    },
    {
      id: "n5-v12",
      term: "いつも / よく / たまに",
      reading: "いつも / よく / たまに",
      meaning: "always / often / occasionally",
      pairOrGroup: "adverb",
      trapWarning:
        "Careful with よく: with positive verbs it means 'often' or 'well', and in reading passages check the exact frequency word so you don't confuse たまに (once in a while) with あまり〜ない (not much).",
      contrast: "いつも (100%) > よく (~70%) > たまに (~20%) > あまり〜ない (~10%) > ぜんぜん〜ない (0%)",
      examples: [
        {
          jp: "わたしは いつも {電車|でんしゃ}で {学校|がっこう}へ {行|い}きます。",
          en: "I always go to school by train.",
        },
        {
          jp: "よく {紅茶|こうちゃ}を {飲|の}みますが、たまに コーヒーも {飲|の}みます。",
          en: "I often drink black tea, and occasionally I drink coffee too.",
        },
      ],
    },
  ],
  grammarTraps: [
    {
      id: "n5-g01",
      pattern: "は vs が",
      meaning: "topic marker vs subject marker",
      formation: "Topic + は (comment)  |  Subject + が (predicate)",
      whyHard:
        "English translates both as the subject, but Japanese separates 'what we are talking about' (は) from 'the exact new/specific thing that does the action or answers a wh-question' (が).",
      contrastPoint:
        "Question words (だれ / なに / どれ) ALWAYS take が, never は. Inside comparisons or descriptions (Xは Yが adjective), は sets the big frame and が zooms in on the attribute.",
      examples: [
        {
          jp: "だれが {鍵|かぎ}を {持|も}っていますか。—— わたしは {持|も}っていませんが、たきさんが {持|も}っています。",
          en: "Who has the key? — I don't have it, but Taki-san does.",
          note: "だれが marks the unknown subject; わたしは sets contrast; たきさんが delivers the new answer.",
        },
        {
          jp: "ともりさんは {声|こえ}が とても きれいです。",
          en: "Tomori-san has a very pretty voice.",
        },
      ],
    },
    {
      id: "n5-g02",
      pattern: "に vs で",
      meaning: "static existence & target vs action location & means",
      formation: "Place + に (ある / いる / 住む / 行く)  |  Place/Tool + で (action verb)",
      whyHard:
        "Both translate as 'at / in' in English, causing constant N5 mistakes. Ask yourself: is something simply existing there (に), or is an event/activity happening there (で)?",
      contrastPoint:
        "Also use で for tools, languages, and transport (ギターで, 日本語で, 電車で). Use に for specific clock times and destinations.",
      examples: [
        {
          jp: "スタジオに ピアノが あります。{毎日|まいにち} その スタジオで {練習|れんしゅう}します。",
          en: "There is a piano in the studio. We practice at that studio every day.",
        },
        {
          jp: "{今日|きょう}は {電車|でんしゃ}で RiNG へ {行|い}きました。",
          en: "Today I went to RiNG by train.",
        },
      ],
    },
    {
      id: "n5-g03",
      pattern: "から・まで vs までに",
      meaning: "continuous time span vs single deadline",
      formation: "Time + から / Time + まで  |  Time + までに",
      whyHard:
        "A single に flips the meaning! まで means an activity continues up until that time (staying, practicing, waiting). までに means a one-shot action must be finished BEFORE that deadline.",
      contrastPoint:
        "Wait/work/open until 5 = 五時まで. Submit/return/arrive BY 5 = 五時までに.",
      examples: [
        {
          jp: "{三時|さんじ}から {五時|ごじ}まで ギターを {練習|れんしゅう}します。",
          en: "I will practice guitar from 3:00 until 5:00.",
          note: "Continuous action across the entire span -> まで.",
        },
        {
          jp: "{金曜日|きんようび}までに {新|あたら}しい ノートを {出|だ}してください。",
          en: "Please submit the new notebook by Friday.",
          note: "Single completion deadline -> までに.",
        },
      ],
    },
    {
      id: "n5-g04",
      pattern: "〜ている",
      meaning: "ongoing action vs resultant state",
      formation: "Verb て-form + いる / います",
      whyHard:
        "English learners expect 〜ている to always mean '-ing', so sentences like 知っています ('know') or 住んでいます ('live') feel strange. With change-of-state verbs, 〜ている describes the resulting condition that remains true now.",
      contrastPoint:
        "Action verb (食べる, 書く) -> happening right now. State-change verb (結婚する, 知る, 住む, 持つ) -> current state. Trap: negative of 知っています is 知りません (NOT *知っていません*!).",
      examples: [
        {
          jp: "そよさんは {今|いま}、{部屋|へや}で ベースを {弾|ひ}いています。",
          en: "Soyo-san is playing bass in the room right now.",
        },
        {
          jp: "{駅|えき}の {近|ちか}くに {住|す}んでいますが、その お{店|みせ}は {知|し}りません。",
          en: "I live near the station, but I don't know that shop.",
          note: "住んでいます = current living state; negative of 知っている is 知りません.",
        },
      ],
    },
    {
      id: "n5-g05",
      pattern: "〜てから vs 〜あとで",
      meaning: "sequence emphasis vs general 'after'",
      formation: "V-て + から  |  V-た + あとで  /  Noun + の + あとで",
      whyHard:
        "They mean almost the same thing, so N5 tests their grammar connectors: から demands the て-form (no nouns!), whereas あとで demands the past た-form or Noun + の.",
      contrastPoint:
        "You can NEVER say *V-てあとで* or *N + から*. Match the exact connector: て + から, た + あとで, N + のあとで.",
      examples: [
        {
          jp: "{手|て}を {洗|あら}ってから、ギターを {触|さわ}ってください。",
          en: "Please wash your hands first, and then touch the guitar.",
        },
        {
          jp: "{練習|れんしゅう}の あとで、みんなで カフェへ {行|い}きました。",
          en: "After practice, everyone went to a cafe together.",
        },
      ],
    },
    {
      id: "n5-g06",
      pattern: "〜ないでください vs 〜なくてもいい vs 〜てはいけない",
      meaning: "three distinct negative obligations",
      formation: "V-ない + でください  |  V-なく + てもいい  |  V-て + はいけない",
      whyHard:
        "All three translate loosely into 'not doing something', so exam options love swapping them to change a rule into a polite request or an optional exception.",
      contrastPoint:
        "ないでください = please don't (polite request). なくてもいい = don't have to (optional). てはいけない = must not (strictly forbidden).",
      examples: [
        {
          jp: "ここでは {写真|しゃしん}を {撮|と}らないでください。",
          en: "Please do not take photos here.",
        },
        {
          jp: "{明日|あした}は {早|はや}く {来|こ}なくてもいいですが、{遅|おく}れてはいけません。",
          en: "You don't have to come early tomorrow, but you must not be late.",
        },
      ],
    },
    {
      id: "n5-g07",
      pattern: "〜のが{上手|じょうず} / {下手|へた} / {好|す}き",
      meaning: "nominalizing a verb phrase with の + が",
      formation: "Verb (dictionary form) + の + が + 上手 / 下手 / 好き / 嫌い",
      whyHard:
        "You cannot put a verb directly before が or adjectives like 好き and 上手. Adding の turns the action into a noun phrase, and the following particle MUST be が (never を!).",
      contrastPoint:
        "Keep the object particle inside the phrase: ギターを 弾く + のが 上手です ('good at playing guitar').",
      examples: [
        {
          jp: "あのんさんは {人|ひと}と {話|はな}すのが とても {好|す}きです。",
          en: "Anon-san really likes talking with people.",
        },
        {
          jp: "わたしは {早|はや}く {起|お}きるのが {下手|へた}です。",
          en: "I am bad at waking up early.",
        },
      ],
    },
    {
      id: "n5-g08",
      pattern: "〜たり〜たりする",
      meaning: "doing things like A and B (non-exhaustive list)",
      formation: "V-た + り、V-た + り + する (conjugate する for tense/politeness)",
      whyHard:
        "Learners forget to close the pattern with する (or します / しました) and mistakenly put past tense inside the first item expecting the whole sentence to be past.",
      contrastPoint:
        "The final する alone carries the tense! Compare 〜て (ordered sequence) vs 〜たり〜たりする (sample examples in no strict order).",
      examples: [
        {
          jp: "{休|やす}みの {日|ひ}は {音楽|おんがく}を {聞|き}いたり、{本|ほん}を {読|よ}んだりします。",
          en: "On my days off, I do things like listening to music and reading books.",
        },
        {
          jp: "{昨日|きのう}は ライブハウスで {歌|うた}ったり、{写真|しゃしん}を {撮|と}ったりしました。",
          en: "Yesterday, we did things like singing and taking photos at the live house.",
        },
      ],
    },
    {
      id: "n5-g09",
      pattern: "〜たほうがいい / 〜ないほうがいい",
      meaning: "giving advice (had better / shouldn't)",
      formation: "V-た + ほうがいい  |  V-ない + ほうがいい",
      whyHard:
        "Even though it gives PRESENT or FUTURE advice, the positive form uses the past た-form! Beginners see 〜た and misread it as past tense.",
      contrastPoint:
        "Positive advice = た-form (休んだほうがいい). Negative advice = ない-form (無理をしないほうがいい).",
      examples: [
        {
          jp: "{風邪|かぜ}ですから、{今日|きょう}は {早|はや}く {寝|ね}たほうがいいですよ。",
          en: "Since you have a cold, you should go to bed early today.",
        },
        {
          jp: "{雨|あめ}が {降|ふ}りそうですから、{傘|かさ}を {忘|わす}れないほうがいいです。",
          en: "It looks like it will rain, so you'd better not forget your umbrella.",
        },
      ],
    },
    {
      id: "n5-g10",
      pattern: "い-adj〜くなる / な-adj・N〜になる",
      meaning: "describing a state change (to become)",
      formation: "い-adj (drop い) + くなる  |  な-adj / Noun + になる",
      whyHard:
        "Adjective type determines the connector: い-adjectives transform to く + なる, while な-adjectives and nouns attach に + なる. Always watch the irregular exception いい -> よくなる!",
      contrastPoint:
        "寒い -> 寒くなる (NOT *寒になる*). 静か -> 静かになる. いい -> よくなる (NOT *いくなる*).",
      examples: [
        {
          jp: "{十月|じゅうがつ}に なって、{夜|よる}は {少|すこ}し {寒|さむ}くなりました。",
          en: "Now that it is October, the nights have become a little cold.",
        },
        {
          jp: "{毎日|まいにち} {練習|れんしゅう}したら、もっと {上手|じょうず}に なりますよ。",
          en: "If you practice every day, you will become even better.",
        },
      ],
    },
  ],
  readings: [
    {
      id: "n5-r01",
      title: "Studio RiNG — Rehearsal Room Notice",
      format: "notice",
      paragraphs: [
        "スタジオ RiNG {練習|れんしゅう}{室|しつ}の お{知|しら}せ",
        "{平日|へいじつ}（{月|げつ}〜{金|きん}）：13:00〜21:00　{学生|がくせい} 1{時間|じかん} 1,000{円|えん}／{大人|おとな} 1{時間|じかん} 1,500{円|えん}",
        "{土曜日|どようび}・{日曜日|にちようび}：10:00〜20:00　{学生|がくせい} 1{時間|じかん} 1,500{円|えん}／{大人|おとな} 1{時間|じかん} 2,000{円|えん}",
        "・{部屋|へや}の {中|なか}で {食|た}べ{物|もの}を {食|た}べてはいけません。{水|みず}やお{茶|ちゃ}は いいです。",
        "・{予約|よやく}を やめたいときは、{前日|ぜんじつ}の 18:00までに {電話|でんわ}してください。",
      ],
      translation:
        "Studio RiNG Practice Room Notice\nWeekdays (Mon–Fri): 13:00–21:00 — Students 1,000 yen/hour; Adults 1,500 yen/hour\nSaturday & Sunday: 10:00–20:00 — Students 1,500 yen/hour; Adults 2,000 yen/hour\n• Do not eat food inside the room. Water and tea are allowed.\n• If you want to cancel a reservation, please call by 18:00 the day before.",
      strategyTip:
        "On notice passages, never read top-to-bottom first. Read the question keyword (e.g., 学生 + 金曜日, or 予約をやめる), then scan straight to that matching line and double-check units (per hour vs total) and deadline particles (までに).",
      questions: [
        {
          id: "n5-r01-q1",
          prompt:
            "{学生|がくせい}が {金曜日|きんようび}に {二時間|にじかん} {部屋|へや}を {使|つか}うとき、いくら {払|はら}いますか。",
          options: ["1,000{円|えん}", "1,500{円|えん}", "2,000{円|えん}", "3,000{円|えん}"],
          correctIndex: 2,
          explanation:
            "Friday falls under 平日 (Mon–Fri), where the student rate is 1,000 yen per 1 hour. For 2 hours: 1,000 × 2 = 2,000 yen (option 3).",
        },
        {
          id: "n5-r01-q2",
          prompt: "この お{知|しら}せと {合|あ}っている ものは どれですか。",
          options: [
            "{部屋|へや}の {中|なか}で おにぎりを {食|た}べてもいいです。",
            "{日曜日|にちようび}は 13:00から {開|あ}いています。",
            "{予約|よやく}を やめたいときは、{前|まえ}の {日|ひ}の 18:00までに {電話|でんわ}します。",
            "{部屋|へや}の {中|なか}では お{茶|ちゃ}を {飲|の}んではいけません。",
          ],
          correctIndex: 2,
          explanation:
            "Notice says: 予約をやめたいときは、前日の 18:00までに 電話してください. Food is forbidden (not allowed), Sunday opens at 10:00 (not 13:00), and water/tea are allowed.",
        },
      ],
    },
    {
      id: "n5-r02",
      title: "Band Practice Schedule Change Email",
      format: "email",
      paragraphs: [
        "みんなへ",
        "{今日|きょう}の ライブハウスの {練習|れんしゅう}は、17:00から {部屋|へや}Aで する {予定|よてい}でした。しかし、{部屋|へや}Aの アンプが {悪|わる}く なりました。",
        "でも、だいじょうぶです。{部屋|へや}Bが あいていますから、17:30から {部屋|へや}Bで {練習|れんしゅう}します。",
        "{新|あたら}しい {歌詞|かし}の プリントを {忘|わす}れないでくださいね。そよ",
      ],
      translation:
        "To everyone,\nToday's practice at the live house was scheduled for Room A starting at 17:00. However, the amp in Room A broke down.\nBut don't worry. Room B is open, so we will practice in Room B starting at 17:30.\nPlease don't forget the printout of the new lyrics. — Soyo",
      strategyTip:
        "Email traps love flipping plans right after pivot words like しかし (however) and でも (but). Always circle the information that comes AFTER the pivot — that is the real updated schedule.",
      questions: [
        {
          id: "n5-r02-q1",
          prompt: "{今日|きょう}の {練習|れんしゅう}は {何時|なんじ}から、どこで しますか。",
          options: [
            "17:00から {部屋|へや}A",
            "17:30から {部屋|へや}A",
            "17:00から {部屋|へや}B",
            "17:30から {部屋|へや}B",
          ],
          correctIndex: 3,
          explanation:
            "After the pivot しかし, the email updates the plan: 17:30から 部屋Bで 練習します. Room A at 17:00 was the old plan.",
        },
        {
          id: "n5-r02-q2",
          prompt: "みんなが {持|も}って {行|い}く ものは {何|なん}ですか。",
          options: [
            "{新|あたら}しい アンプ",
            "{新|あたら}しい {歌詞|かし}の プリント",
            "スタジオの チケット",
            "{部屋|へや}Aの {鍵|かぎ}",
          ],
          correctIndex: 1,
          explanation:
            "The closing line reminds everyone: 新しい 歌詞の プリントを 忘れないでくださいね ('Please don't forget the new lyrics printout').",
        },
      ],
    },
    {
      id: "n5-r03",
      title: "Notebook Entry — On the Way to RiNG",
      format: "diary",
      paragraphs: [
        "{今日|きょう}の {帰|かえ}り、スタジオへ {行|い}く {道|みち}で {光|ひか}る {石|いし}を {見|み}つけました。{小|ちい}さいけれど、とても きれいだったので、ポケットに {入|い}れました。",
        "スタジオに {着|つ}いてから、{昨日|きのう} {書|か}いた {言葉|ことば}を みんなに {見|み}せました。{少|すこ}し はずかしかったけれど、あのんさんが「いい タイトルだね」と {言|い}って くれました。",
        "らぁなさんが その {言葉|ことば}を {読|よ}みながら、すぐ ギターで {新|あたら}しい メロディーを {弾|ひ}きました。{明日|あした}も また {五人|ごにん}で いい {曲|きょく}を {作|つく}りたいです。",
      ],
      translation:
        "On the way back today, on the road to the studio, I found a shiny stone. It was small, but it was so pretty that I put it in my pocket.\nAfter arriving at the studio, I showed everyone the words I wrote yesterday. I was a little embarrassed, but Anon-san said, 'That's a nice title.'\nWhile reading those words, Rāna-san immediately played a new melody on the guitar. Tomorrow, too, I want to make a good song with all five of us again.",
      strategyTip:
        "Japanese diaries drop the subject わたし repeatedly. When a verb ends with a personal reaction (見つけました, 入れました, はずかしかった), track it back to the writer — and watch 〜てくれました to catch who gave kind help to the writer.",
      questions: [
        {
          id: "n5-r03-q1",
          prompt: "この ノートを {書|か}いた {人|ひと}が ポケットに {入|い}れた ものは {何|なん}ですか。",
          options: [
            "ギターの ピック",
            "{光|ひか}る {小|ちい}さい {石|いし}",
            "{昨日|きのう} {書|か}いた {言葉|ことば}",
            "タイトルの メモ",
          ],
          correctIndex: 1,
          explanation:
            "The opening paragraph describes finding 光る 石 (a shiny stone) that was small and pretty, so the writer put it in their pocket (ポケットに 入れました).",
        },
        {
          id: "n5-r03-q2",
          prompt: "だれが ギターで {新|あたら}しい メロディーを {弾|ひ}きましたか。",
          options: [
            "ノートを {書|か}いた {人|ひと}",
            "あのんさん",
            "らぁなさん",
            "そよさん",
          ],
          correctIndex: 2,
          explanation:
            "Paragraph 3 clearly marks the subject with が: らぁなさんが ... ギターで 新しい メロディーを 弾きました. Anon-san commented on the title.",
        },
      ],
    },
  ],
  drills: [
    {
      id: "n5-d01",
      kind: "kanji",
      prompt: "Choose the correct reading for the kanji 一昨日.",
      sentence: "一昨日、ライブハウスの まえで あのんと あいました。",
      options: ["きのう", "おととい", "あさって", "ひとりび"],
      correctIndex: 1,
      explanation:
        "一昨日 is an irregular fused kanji word read おととい ('day before yesterday'). きのう is 昨日 and あさって is 明後日.",
    },
    {
      id: "n5-d02",
      kind: "kanji",
      prompt: "Choose the correct reading for the calendar date 八日.",
      sentence: "コンサートは {来月|らいげつ}の 八日 に あります。",
      options: ["よっか", "なぬか", "ようか", "やっか"],
      correctIndex: 2,
      explanation:
        "八日 is read ようか (long vowel う). Watch the contrast with 四日, which is よっか (small っ).",
    },
    {
      id: "n5-d03",
      kind: "kanji",
      prompt: "Choose the correct reading for the date 二十日.",
      sentence: "{試験|しけん}は {五月|ごがつ}の 二十日 です。",
      options: ["にじゅうにち", "はたち", "ふつか", "はつか"],
      correctIndex: 3,
      explanation:
        "The 20th day of the month (二十日) is always read はつか. はたち means 20 years old (二十歳), and ふつか is the 2nd (二日).",
    },
    {
      id: "n5-d04",
      kind: "vocab",
      prompt: "Choose the correct pronunciation for 3本.",
      sentence: "ギターの げんを 3本 {買|か}いました。",
      options: ["さんぼん", "さんほん", "さんぽん", "みほん"],
      correctIndex: 0,
      explanation:
        "With the counter 〜本, the number 3 triggers voiced rendaku: さんぼん. (1・6・8・10 use ぽん; 2・4・5・7・9 use ほん.)",
    },
    {
      id: "n5-d05",
      kind: "vocab",
      prompt: "Pick the natural negative reply that pairs with まだ.",
      sentence:
        "A「もう {昼|ひる}ごはんを {食|た}べましたか。」\nB「いいえ、まだ （　）。」",
      options: [
        "{食|た}べました",
        "{食|た}べませんでした",
        "{食|た}べています",
        "{食|た}べていません",
      ],
      correctIndex: 3,
      explanation:
        "'Haven't done yet' in Japanese is ALWAYS まだ〜ていません, never *まだ〜ませんでした*.",
    },
    {
      id: "n5-d06",
      kind: "vocab",
      prompt:
        "Choose the verb that means 'Tomori-san borrowed a notebook from Anon-san.'",
      sentence: "ともりさんは あのんさんに ノートを （　）。",
      options: [
        "{借|か}りました",
        "{貸|か}しました",
        "{教|おし}えました",
        "{売|う}りました",
      ],
      correctIndex: 0,
      explanation:
        "借りる means 'to borrow (from someone marked with に/から)'. 貸す means the opposite ('to lend to someone').",
    },
    {
      id: "n5-d07",
      kind: "grammar",
      prompt: "Choose the particle that expresses a completion deadline.",
      sentence:
        "{土曜日|どようび} （　） {新|あたら}しい {曲|きょく}の ギターを {覚|おぼ}えてください。",
      options: ["まで", "から", "までに", "ごろに"],
      correctIndex: 2,
      explanation:
        "Memorizing the song is a completion action that must finish BY Saturday, so you need the deadline particle までに (not continuous span まで).",
    },
    {
      id: "n5-d08",
      kind: "grammar",
      prompt: "Choose the correct nominalizer + particle pair.",
      sentence: "らぁなさんは ギターを {弾|ひ}く （　） {上手|じょうず}です。",
      options: ["のを", "のが", "ことに", "では"],
      correctIndex: 1,
      explanation:
        "Skill/preference adjectives (上手, 下手, 好き, 嫌い) take のが after a dictionary-form verb phrase — never を.",
    },
    {
      id: "n5-d09",
      kind: "star-order",
      prompt:
        "Arrange the 4 pieces into the blank slots and select the piece that goes in ★.",
      sentence: "あした {五時|ごじ} ＿ ＿ ★ ＿ 。",
      options: ["スタジオに", "{来|き}て", "までに", "ください"],
      correctIndex: 1,
      explanation:
        "Correct order: あした 五時 [までに] [スタジオに] [★ 来て] [ください] 。 ('Please come to the studio by 5:00 tomorrow.') までに attaches directly to 五時, and 来てください closes the request, putting 来て on ★.",
    },
    {
      id: "n5-d10",
      kind: "star-order",
      prompt:
        "Arrange the 4 pieces into the blank slots and select the piece that goes in ★.",
      sentence: "そよさんは ＿ ＿ ★ ＿ {言|い}いました。",
      options: ["{練習|れんしゅう}", "あとで", "の", "{帰|かえ}ると"],
      correctIndex: 1,
      explanation:
        "Correct order: そよさんは [練習] [の] [★ あとで] [帰ると] 言いました。 ('Soyo-san said she would go home after practice.') Noun + の + あとで requires の between 練習 and あとで, placing あとで on ★.",
    },
  ],
};
