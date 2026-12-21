import type { JlptLevelData } from "./types";

export const n4Data: JlptLevelData = {
  level: "n4",
  code: "N4",
  stageTitle: "Encore Stage — Nuance, Pairs & Keigo",
  jpSubtitle: "アンコール · ニュアンスと敬語",
  description:
    "Master the real N4 bottlenecks where learners lose points: ateji & lookalike kanji, transitive/intransitive verb pairs, giving-receiving direction, passive & causative chains, four conditionals, keigo polarity, reading pivot logic, and star-order syntax.",
  focusSummary:
    "100% written JLPT N4 training — Kanji Traps, Vocab Pairs, Grammar Nuance, Reading Comprehension, and Star-Order Drills.",
  totalStudyItems: 39,
  kanjiTraps: [
    {
      id: "n4-k01",
      target: "{去年|きょねん}",
      reading: "きょねん",
      meaning: "last year",
      category: "irregular-reading",
      trapWarning:
        "Never read 去 as さ in this word — in everyday speech it is always きょねん. Formal さくねん is written 昨年, not 去年.",
      lookalike: "昨年 (さくねん, formal) vs 去年 (きょねん, standard)",
      mnemonic:
        "A year that is 'gone' (去る → さる) drops the さ and leaps forward as きょ — like throwing last year's ticket away.",
      examples: [
        {
          jp: "{去年|きょねん}の {秋|あき}、{初|はじ}めて ライブハウスで {歌|うた}いました。",
          en: "Last autumn, I sang at a live house for the first time.",
        },
        {
          jp: "{去年|きょねん}より {漢字|かんじ}が {読|よ}める ように なりました。",
          en: "I can read more kanji now compared to last year.",
        },
      ],
    },
    {
      id: "n4-k02",
      target: "{兄弟|きょうだい}",
      reading: "きょうだい",
      meaning: "siblings / brothers",
      category: "irregular-reading",
      trapWarning:
        "Watch the long vowel きょう and the rendaku だい! Reading けいてい is only for stiff literary usage, and writing きょだい means 'giant' (巨大).",
      lookalike: "兄弟 (きょうだい, siblings) vs 巨大 (きょだい, huge)",
      mnemonic:
        "Extend the う to hold room for ALL your siblings (きょう-だい); drop the う and you shrink it into a giant monster (きょだい).",
      examples: [
        {
          jp: "{私|わたし}は {三人|さんにん} {兄弟|きょうだい}の {二番目|にばんめ}です。",
          en: "I am the middle child of three siblings.",
        },
        {
          jp: "{兄弟|きょうだい}で よく {同|おな}じ バンドの {曲|きょく}を {弾|ひ}きます。",
          en: "My siblings and I often play songs by the same band.",
        },
      ],
    },
    {
      id: "n4-k03",
      target: "お{土産|みやげ}",
      reading: "おみやげ",
      meaning: "souvenir / local gift",
      category: "ateji",
      trapWarning:
        "Do NOT read 土産 as どさん on JLPT N4! The kanji literally mean 'product of the land,' yet the entire compound takes the indivisible ateji reading みやげ.",
      mnemonic:
        "Think of bringing a local shrine gift (宮 → みや, miya) + giving it away (あげ) — みやげ from a trip!",
      examples: [
        {
          jp: "{京都|きょうと}の お{土産|みやげ}に {抹茶|まっちゃ}の お{菓子|かし}を {買|か}いました。",
          en: "I bought matcha sweets as a souvenir from Kyoto.",
        },
        {
          jp: "{旅行|りょこう}から {戻|もど}ったら、{部員|ぶいん}に お{土産|みやげ}を {渡|わた}す つもりです。",
          en: "When I get back from the trip, I plan to give souvenirs to the club members.",
        },
      ],
    },
    {
      id: "n4-k04",
      target: "{田舎|いなか}",
      reading: "いなか",
      meaning: "countryside / rural hometown",
      category: "ateji",
      trapWarning:
        "Classic ateji trap: 田 (rice field) + 舎 (hut) has NO normal on/kun combination that yields いなか. Memorize the whole word as one unit.",
      mnemonic:
        "Picture a quiet hut (舎) sitting 'in a' wide rice field (田) — 'inaka' sounds right like 'in a' quiet village.",
      examples: [
        {
          jp: "{夏休|なつやす}みは {祖母|そぼ}が {住|す}む {田舎|いなか}へ {帰|かえ}ります。",
          en: "During summer break, I return to the countryside where my grandmother lives.",
        },
        {
          jp: "{田舎|いなか}の {夜|よる}は {静|しず}かで、{星|ほし}が きれいに {見|み}えます。",
          en: "Nights in the countryside are quiet, and you can see the stars clearly.",
        },
      ],
    },
    {
      id: "n4-k05",
      target: "{時計|とけい}",
      reading: "とけい",
      meaning: "clock / watch",
      category: "ateji",
      trapWarning:
        "Learners regularly guess じけい because 時 is normally じ. In this single compound, 時 shrinks to と — とけい.",
      lookalike: "時計 (とけい, clock) vs 時間 (じかん, time)",
      mnemonic:
        "A clock goes 'tick-tock' (とけい), not 'ji-kock'! When time is measured by a device, listen for the と.",
      examples: [
        {
          jp: "{教室|きょうしつ}の {時計|とけい}は 5{分|ふん} {進|すす}んでいます。",
          en: "The classroom clock is running five minutes fast.",
        },
        {
          jp: "{練習|れんしゅう}に {遅|おく}れない ように、いつも {腕時計|うでどけい}を {見|み}ます。",
          en: "I always check my wristwatch so I won't be late to practice.",
          note: "Notice the rendaku in うでどけい (wristwatch)!",
        },
      ],
    },
    {
      id: "n4-k06",
      target: "{眼鏡|めがね}",
      reading: "めがね",
      meaning: "eyeglasses",
      category: "ateji",
      trapWarning:
        "Never read 眼鏡 as がんきょう on everyday N4 reading questions! The standard reading is めがね (目 + 鏡 with rendaku: がね).",
      mnemonic:
        "Literally 'eye mirrors' — old spoken 目 (め) + かがみ (mirror) softened into めがね over time.",
      examples: [
        {
          jp: "{眼鏡|めがね}を かけて いないと、{遠|とお}くの {楽譜|がくふ}が {見|み}えません。",
          en: "If I'm not wearing my glasses, I can't see sheet music far away.",
        },
        {
          jp: "{昨日|きのう} {買|か}った ばかりの {眼鏡|めがね}を {机|つくえ}の {上|うえ}に {置|お}き{忘|わす}れました。",
          en: "I accidentally left the glasses I just bought yesterday on the desk.",
        },
      ],
    },
    {
      id: "n4-k07",
      target: "{八百屋|やおや}",
      reading: "やおや",
      meaning: "greengrocer / produce shop",
      category: "ateji",
      trapWarning:
        "One of the most famous N4 ateji traps: 八百 literally says '800,' NOT はっぴゃくや! It is read やおや (old native number 八百 = countless varieties).",
      lookalike: "八百 (はっぴゃく, 800) vs 八百屋 (やおや, produce shop)",
      mnemonic:
        "A produce shop sells 'ya-o' — loads and loads of vegetables, so it uses native やお instead of math class はっぴゃく.",
      examples: [
        {
          jp: "{駅|えき}の {近|ちか}くに {安|やす}い {八百屋|やおや}が あります。",
          en: "There is an inexpensive greengrocer near the station.",
        },
        {
          jp: "{八百屋|やおや}で {新|あたら}しい トマトと きゅうりを {買|か}いました。",
          en: "I bought fresh tomatoes and cucumbers at the produce shop.",
        },
      ],
    },
    {
      id: "n4-k08",
      target: "{梅雨|つゆ}",
      reading: "つゆ",
      meaning: "rainy season (June–July)",
      category: "ateji",
      trapWarning:
        "Don't guess ばいう or うめあめ on N4! While ばいう appears in formal weather forecasts (梅雨前線), the everyday standalone word is strictly つゆ.",
      mnemonic:
        "Early summer plums (梅) drip with dew (露 → つゆ) — the sound of rain dew gives the entire season the name つゆ.",
      examples: [
        {
          jp: "{今年|ことし}の {梅雨|つゆ}は なかなか {明|あ}けませんね。",
          en: "This year's rainy season just won't end, will it?",
        },
        {
          jp: "{梅雨|つゆ}の {時期|じき}は ギターの げんを {気|き}をつけて {守|まも}ります。",
          en: "During the rainy season, I carefully protect my guitar strings.",
        },
      ],
    },
    {
      id: "n4-k09",
      target: "{紅葉|もみじ}",
      reading: "もみじ",
      meaning: "Japanese maple / autumn red leaves",
      category: "ateji",
      trapWarning:
        "Double-reading trap! As a general phenomenon ('autumn foliage viewing'), 紅葉 can be read こうよう. For the maple tree or red maple leaves themselves, JLPT tests the ateji もみじ.",
      lookalike: "紅葉: もみじ (maple tree/leaves) vs こうよう (autumn colors season)",
      mnemonic:
        "Mom (も) admires the crimson maple (みじ)! Remember: もみじ = maple tree; こうよう = the whole mountain turning red/yellow.",
      examples: [
        {
          jp: "{公園|こうえん}の {紅葉|もみじ}が {真|ま}っ{赤|か}に なって きれいです。",
          en: "The Japanese maple leaves in the park have turned bright red and look lovely.",
        },
        {
          jp: "{十一月|じゅういちがつ}に なると、{山|やま}の {紅葉|こうよう}を {見|み}に {行|い}く {人|ひと}が {増|ふ}えます。",
          en: "When November arrives, more people go to see the autumn foliage in the mountains.",
          note: "Here 紅葉 is used for the overall autumn color season, so it is read こうよう.",
        },
      ],
    },
    {
      id: "n4-k10",
      target: "{相撲|すもう}",
      reading: "すもう",
      meaning: "sumo wrestling",
      category: "ateji",
      trapWarning:
        "Neither 相 (そう/あい) nor 撲 (ぼく) normally gives すもう. Also watch the long vowel: write すもう with う, never すも.",
      mnemonic:
        "Just link the iconic shapes of two wrestlers facing each other (相) and striking (撲) directly to the world-famous word すもう.",
      examples: [
        {
          jp: "{祖父|そふ}は テレビで {相撲|すもう}を {見|み}るのが {好|す}きです。",
          en: "My grandfather loves watching sumo wrestling on TV.",
        },
        {
          jp: "{来月|らいげつ}、{両国|りょうごく}で {初|はじ}めて {相撲|すもう}の {試合|しあい}を {見|み}る {予定|よてい}です。",
          en: "Next month, I plan to watch a sumo match for the first time in Ryogoku.",
        },
      ],
    },
    {
      id: "n4-k11",
      target: "待 vs 持",
      reading: "まつ (待) / もつ (持)",
      meaning: "wait vs hold / carry",
      category: "lookalike",
      trapWarning:
        "Their right side (寺) is identical! Under exam speed pressure, learners constantly swap 彳 (step/street) and 扌 (hand).",
      lookalike: "待 (彳 = step/street → wait) vs 持 (扌 = hand → hold)",
      mnemonic:
        "Wait on the STREET (彳 → 待). Hold with your HAND (扌 → 持). Look strictly at the leftmost radical before answering!",
      examples: [
        {
          jp: "{改札|かいさつ}の {前|まえ}で 10{分|ぷん} {待|ま}って ください。",
          en: "Please wait ten minutes in front of the ticket gate.",
        },
        {
          jp: "{重|おも}い アンプを {一緒|いっしょ}に {持|も}って もらえますか。",
          en: "Could you help me carry the heavy amp together?",
        },
      ],
    },
    {
      id: "n4-k12",
      target: "貸 vs 賃",
      reading: "かす (貸) / ちん (賃)",
      meaning: "lend vs fare / rent / wage",
      category: "lookalike",
      trapWarning:
        "Both share the money radical 貝 on the bottom! 貸 has 代 (substitute/exchange) on top; 賃 has 任 (entrust/duty) on top. Bonus N4 lookalikes to watch: 未 (not yet, shorter top bar) vs 末 (end, longer top bar), and 鳥 (bird, has eye stroke inside) vs 島 (island, has 山 mountain at the bottom).",
      lookalike: "貸 (代+貝 → lend) vs 賃 (任+貝 → rent/fare); bonus: 未 vs 末, 鳥 vs 島",
      mnemonic:
        "代 in 貸 reminds you to 'substitute' an item to a friend (lend). 任 in 賃 reminds you of your monthly rent 'duty' (家賃 やちん / 運賃 うんちん).",
      examples: [
        {
          jp: "{先週|せんしゅう}、{友達|ともだち}に {英語|えいご}の ノートを {貸|か}しました。",
          en: "Last week, I lent my English notebook to a friend.",
        },
        {
          jp: "この {部屋|へや}は {駅|えき}から {近|ちか}いのに、{家賃|やちん}が {安|やす}いです。",
          en: "Even though this room is close to the station, the rent is cheap.",
        },
      ],
    },
  ],
  vocabTraps: [
    {
      id: "n4-v01",
      term: "{開|あ}ける / {開|あ}く",
      reading: "あける (vt) / あく (vi)",
      meaning: "to open something / to open (by itself)",
      pairOrGroup: "pair",
      trapWarning:
        "Match the particle! Use を with 他動詞 開ける (あける, an agent acts on an object). Use が with 自動詞 開く (あく, state change or automatic door).",
      contrast: "窓を開ける (I open the window) vs 窓が開く (the window opens / is open)",
      examples: [
        {
          jp: "{暑|あつ}いので、{部屋|へや}の {窓|まど}を {開|あ}けて ください。",
          en: "It's hot, so please open the window in the room.",
        },
        {
          jp: "{朝|あさ} 9{時|じ}に {駅|えき}の シャッターが {開|あ}きます。",
          en: "The station shutters open at 9 a.m.",
        },
      ],
    },
    {
      id: "n4-v02",
      term: "{閉|し}める / {閉|し}まる",
      reading: "しめる (vt) / しまる (vi)",
      meaning: "to close something / to close (by itself)",
      pairOrGroup: "pair",
      trapWarning:
        "Look for the -aru ending! Verbs ending in -aru (閉まる, 集まる, 決まる) are almost always intransitive (が). Don't write ドアを閉まる!",
      contrast: "ドアを閉める (close the door) vs ドアが閉まる (the door closes)",
      examples: [
        {
          jp: "{冬|ふゆ}は {出|で}る {前|まえ}に しっかり ドアを {閉|し}めて ください。",
          en: "In winter, please close the door firmly before leaving.",
        },
        {
          jp: "もうすぐ {電車|でんしゃ}の ドアが {閉|し}まります。ご{注意|ちゅうい} ください。",
          en: "The train doors will close shortly. Please be careful.",
        },
      ],
    },
    {
      id: "n4-v03",
      term: "つける / つく",
      reading: "つける (vt) / つく (vi)",
      meaning: "to turn on / to come on",
      pairOrGroup: "pair",
      trapWarning:
        "Often written in kana on N4! Watch the classic exam trick: 電気が ついています (でんきがついています — the light is on, resultant state, NOT ongoing action).",
      contrast: "電気をつける (turn on the light) vs 電気がつく (the light turns on)",
      examples: [
        {
          jp: "{暗|くら}く なったので、スタジオの {電気|でんき}を つけましょう。",
          en: "It got dark, so let's turn on the studio lights.",
        },
        {
          jp: "あ、{会議室|かいぎしつ}の {電気|でんき}が ついて いますよ。だれか いるのかも。",
          en: "Oh, the meeting room light is on. Maybe someone is inside.",
        },
      ],
    },
    {
      id: "n4-v04",
      term: "{消|け}す / {消|き}える",
      reading: "けす (vt) / きえる (vi)",
      meaning: "to turn off / erase vs to go out / vanish",
      pairOrGroup: "pair",
      trapWarning:
        "Both share the exact same kanji 消, yet the stem vowel shifts completely: け- (transitive, を) vs き- (intransitive, が)!",
      contrast: "エアコンを消す (turn off the AC) vs 火が消える (the fire goes out)",
      examples: [
        {
          jp: "{帰|かえ}る {前|まえ}に エアコンの {電源|でんげん}を {消|け}しました。",
          en: "I turned off the air conditioner before leaving.",
        },
        {
          jp: "{突然|とつぜん}、ステージの ライトが ぜんぶ {消|き}えました。",
          en: "Suddenly, all of the stage lights went out.",
        },
      ],
    },
    {
      id: "n4-v05",
      term: "{壊|こわ}す / {壊|こわ}れる",
      reading: "こわす (vt) / こわれる (vi)",
      meaning: "to break something / to break down",
      pairOrGroup: "pair",
      trapWarning:
        "Use 壊れる (こわれる) when you want to avoid blaming someone (or when a machine simply fails). Use 壊す (こわす) when someone causes the damage — or in passive 壊される.",
      contrast: "パソコンを壊す (break a laptop) vs パソコンが壊れる (a laptop breaks)",
      examples: [
        {
          jp: "うっかりして {弟|おとうと}の おもちゃを {壊|こわ}して しまいました。",
          en: "I carelessly ended up breaking my younger brother's toy.",
        },
        {
          jp: "{古|ふる}い マイクが {壊|こわ}れて、{音|おと}が {出|で}なく なりました。",
          en: "The old microphone broke, and no sound comes out anymore.",
        },
      ],
    },
    {
      id: "n4-v06",
      term: "{並|なら}べる / {並|なら}ぶ",
      reading: "ならべる (vt) / ならぶ (vi)",
      meaning: "to line up objects / to stand in line",
      pairOrGroup: "pair",
      trapWarning:
        "People queue with 並ぶ (ならぶ, が / に), while objects placed in order by a person take 並べる (ならべる, を).",
      contrast: "いすを並べる (arrange chairs) vs 行列に並ぶ (wait in a line)",
      examples: [
        {
          jp: "{開演|かいえん}の {前|まえ}に、{机|つくえ}の {上|うえ}に チケットを {並|なら}べました。",
          en: "Before the show started, I lined up the tickets on the table.",
        },
        {
          jp: "パン{屋|や}の {前|まえ}に たくさんの {人|ひと}が {並|なら}んで います。",
          en: "Many people are standing in line in front of the bakery.",
        },
      ],
    },
    {
      id: "n4-v07",
      term: "{集|あつ}める / {集|あつ}まる",
      reading: "あつめる (vt) / あつまる (vi)",
      meaning: "to collect / gather something vs to gather together",
      pairOrGroup: "pair",
      trapWarning:
        "Spot the -aru pattern again! Students gather (が集まる) at the station, whereas someone collects stamps or feedback (を集める).",
      contrast: "お金を集める (collect money) vs 駅前で人が集まる (people gather at the station)",
      examples: [
        {
          jp: "{文化祭|ぶんかさい}の ために、{部員|ぶいん}から アンケートを {集|あつ}めました。",
          en: "For the school festival, I collected survey responses from the club members.",
        },
        {
          jp: "6{時|じ}に スタジオの ロビーに {全員|ぜんいん} {集|あつ}まって ください。",
          en: "Everyone, please gather in the studio lobby at 6 o'clock.",
        },
      ],
    },
    {
      id: "n4-v08",
      term: "{決|き}める / {決|き}まる",
      reading: "きめる (vt) / きまる (vi)",
      meaning: "to decide / to be decided",
      pairOrGroup: "pair",
      trapWarning:
        "This pair mirrors ことにする vs ことになる! Use 決める (きめる) for personal choice (を) and 決まる (きまる) for an outcome set by a group or schedule (が).",
      contrast: "日を決める (set the date) vs 日が決まる (the date is decided)",
      examples: [
        {
          jp: "{次|つぎ}の ライブの {曲目|きょくめい}を {今日|きょう}じゅうに {決|き}めたいです。",
          en: "I want to decide the setlist for the next live show by the end of today.",
        },
        {
          jp: "やっと {発表会|はっぴょうかい}の {場所|ばしょ}が {決|き}まりました。",
          en: "The venue for the recital has finally been decided.",
        },
      ],
    },
    {
      id: "n4-v09",
      term: "{見|み}つける / {見|み}つかる",
      reading: "みつける (vt) / みつかる (vi)",
      meaning: "to find (actively) / to be found",
      pairOrGroup: "pair",
      trapWarning:
        "Huge N4 speaking & grammar mistake: saying 財布を見つかりました! Never mix を with 見つかる (みつかる). Either 財布を見つけました or 財布が見つかりました.",
      contrast: "かぎを見つける (I found the key) vs かぎが見つかる (the key turned up)",
      examples: [
        {
          jp: "{本屋|ほんや}で ずっと {探|さが}して いた {楽譜|がくふ}を {見|み}つけました。",
          en: "I found the sheet music I had been searching for at the bookstore.",
        },
        {
          jp: "なくした {学生証|がくせいしょう}が {無事|ぶじ}に {見|み}つかって {安心|あんしん}しました。",
          en: "I was relieved that my lost student ID was safely found.",
        },
      ],
    },
    {
      id: "n4-v10",
      term: "{落|お}とす / {落|お}ちる",
      reading: "おとす (vt) / おちる (vi)",
      meaning: "to drop something / to fall down",
      pairOrGroup: "pair",
      trapWarning:
        "Look at the ending: -su (落とす) is ALWAYS transitive (を), while -iru (落ちる) is intransitive (が). Also remember: 試験に落ちる (しけんにおちる) = fail an exam!",
      contrast: "スマホを落とす (drop a phone) vs 葉が落ちる (leaves fall)",
      examples: [
        {
          jp: "{階段|かいだん}で {財布|さいふ}を {落|お}として しまいました。",
          en: "I accidentally dropped my wallet on the stairs.",
        },
        {
          jp: "{風|かぜ}が {強|つよ}くて、{木|き}の {葉|は}が たくさん {落|お}ちています。",
          en: "The wind is strong, so lots of tree leaves have fallen.",
        },
      ],
    },
    {
      id: "n4-v11",
      term: "{直|なお}す / {直|なお}る",
      reading: "なおす (vt) / なおる (vi)",
      meaning: "to fix / correct vs to be repaired / get better",
      pairOrGroup: "pair",
      trapWarning:
        "Don't confuse the kanji either: 治る/治す is used specifically for illness/injuries, while 直る/直す is for objects, habits, and mistakes!",
      contrast: "間違いを直す (correct a mistake) vs 機械が直る (the machine gets fixed)",
      examples: [
        {
          jp: "{先生|せんせい}に {作文|さくぶん}の {間違い|まちがい}を {直|なお}して いただきました。",
          en: "My teacher kindly corrected the mistakes in my essay.",
        },
        {
          jp: "{修理|しゅうり}に {出|だ}した ギターが {来週|らいしゅう} {直|なお}ります。",
          en: "The guitar I sent in for repair will be fixed next week.",
        },
      ],
    },
    {
      id: "n4-v12",
      term: "なかなか / すっかり / やっと",
      reading: "なかなか / すっかり / やっと",
      meaning: "not easily / completely / finally (after effort)",
      pairOrGroup: "adverb",
      trapWarning:
        "Three high-frequency N4 adverbs with strict pairing rules: なかなか almost always takes a negative verb ('doesn't easily'); すっかり means '100% changed from before'; やっと conveys relief after long effort or waiting.",
      contrast: "なかなか + Neg (frustration) vs すっかり (total change) vs やっと (relieved success)",
      examples: [
        {
          jp: "30{分|ぷん} {待|ま}ったのに、バスが なかなか {来|こ}ませんでした。",
          en: "Even though I waited 30 minutes, the bus wouldn't come.",
        },
        {
          jp: "{毎日|まいにち} {練習|れんしゅう}して、やっと その {曲|きょく}が {弾|ひ}ける ように なりました。",
          en: "After practicing every day, I can finally play that song.",
        },
        {
          jp: "{春|はる}に なって、{空|そら}が すっかり {暖|あたた}かく なりました。",
          en: "Now that spring is here, the weather has completely turned warm.",
        },
      ],
    },
  ],
  grammarTraps: [
    {
      id: "n4-g01",
      pattern: "あげる / くれる / もらう",
      meaning: "give (outward) / give (to me) / receive",
      formation: "V-て + あげる / くれる / もらう (or Nを + verb)",
      whyHard:
        "English translates both あげる and くれる as 'give,' yet Japanese strictly locks the camera to the speaker's in-group (私・家族・仲間)! Using あげる when someone helps YOU sounds arrogant or unnatural.",
      contrastPoint:
        "くれる: Other → Me (subject = giver). もらう: Me ← Other (subject = receiver, giver takes に/から). あげる: Me → Other (subject = giver).",
      examples: [
        {
          jp: "{私|わたし}は {友達|ともだち}に {日本語|にほんご}の ノートを {貸|か}して あげました。",
          en: "I lent my Japanese notebook to my friend (as a favor).",
        },
        {
          jp: "{先輩|せんぱい}が {新|あたら}しい コードを {教|おし}えて くれました。",
          en: "My senior kindly taught me the new chords.",
          note: "Camera stays on me as the beneficiary, so 先輩 uses が + くれる.",
        },
        {
          jp: "{私|わたし}は {先輩|せんぱい}に {新|あたら}しい コードを {教|おし}えて もらいました。",
          en: "I had my senior teach me the new chords.",
          note: "Same event as above, shifted so 私 is the subject and 先輩 takes に.",
        },
      ],
    },
    {
      id: "n4-g02",
      pattern: "{受身|うけみ}（〜られる）",
      meaning: "passive voice & suffering passive",
      formation: "G1: u → a + れる · G2: る → られる · する → される · 来る → こられる",
      whyHard:
        "Japanese adds an extra pattern with NO direct English equivalent: the suffering passive (被害の受身), where even intransitive verbs like 雨に降られる express feeling inconvenienced!",
      contrastPoint:
        "Direct passive (ほめられた = was praised) vs Suffering passive (雨に降られた = got rained on / brother broke my watch = 弟に時計を壊された).",
      examples: [
        {
          jp: "{練習|れんしゅう}の {帰|かえ}りに、{急|きゅう}な {雨|あめ}に {降|ふ}られました。",
          en: "On the way back from practice, I got caught in a sudden rain.",
        },
        {
          jp: "{兄|あに}に {大切|たいせつ}な ノートを {勝手|かって}に {読|よ}まれて しまいました。",
          en: "My older brother read my precious notebook without asking (and I hated it).",
        },
        {
          jp: "{先生|せんせい}に {発音|はつおん}を ほめられて、とても うれしかったです。",
          en: "I was praised by my teacher for my pronunciation and felt very happy.",
        },
      ],
    },
    {
      id: "n4-g03",
      pattern: "{使役|しえき}（〜させる） vs {使役受身|しえきうけみ}（〜させられる）",
      meaning: "make/let someone do vs be made/forced to do",
      formation: "G1: u → a + せる / される (except す → させる) · G2: る → させる / させられる",
      whyHard:
        "Two notorious N4 hurdles: (1) telling apart 'make do' vs 'let do' from context, and (2) mastering the shortened G1 causative-passive 〜される (e.g., 書かされる, 待たされる) vs 〜させられる!",
      contrastPoint:
        "Causative: Boss/teacher is subject (先生が生徒に書かせる). Causative-passive: Person forced to act is subject (生徒が先生に書かされる).",
      examples: [
        {
          jp: "{母|はは}は {私|わたし}に {毎日|まいにち} {野菜|やさい}を {食|た}べさせます。",
          en: "My mother makes me eat vegetables every day.",
        },
        {
          jp: "{部長|ぶちょう}に {残業|ざんぎょう}させられて、ライブに {間|ま}に {合|あ}いませんでした。",
          en: "I was made to work overtime by my manager and missed the live show.",
        },
        {
          jp: "{人気|にんき}の {店|みせ}だったので、{外|そと}で 1{時間|じかん}も {待|ま}たされました。",
          en: "Because it was a popular shop, I was forced to wait outside for a whole hour.",
          note: "Shortened Group 1 causative-passive: 待つ → 待たされる.",
        },
      ],
    },
    {
      id: "n4-g04",
      pattern: "〜てある vs 〜ておく vs 〜てしまう",
      meaning: "prepared state vs advance prep vs regret / completion",
      formation: "V-て + ある (usually vt + が) · V-て + おく · V-て + しまう (colloquial 〜ちゃう)",
      whyHard:
        "All three attach to V-て yet point in different time directions: 〜てある observes a deliberate state NOW; 〜ておく prepares FOR THE FUTURE; 〜てしまう wraps up an action completely or with regret.",
      contrastPoint:
        "窓が開けてある (someone intentionally left it open) vs 窓を開けておく (I'll open it in advance) vs 窓を開けてしまった (oops / finished opening it).",
      examples: [
        {
          jp: "ホワイトボードに {次|つぎ}の {集合時間|しゅうごうじかん}が {書|か}いて あります。",
          en: "The next meeting time is written on the whiteboard (by someone intentionally).",
        },
        {
          jp: "{明日|あした}の {撮影|さつえい}の {前|まえ}に、カメラを {充電|じゅうでん}して おきます。",
          en: "I'll charge the camera in advance before tomorrow's shoot.",
        },
        {
          jp: "{電車|でんしゃ}の {中|なか}に {楽譜|がくふ}を {忘|わす}れて しまいました。",
          en: "I accidentally left my sheet music on the train.",
        },
      ],
    },
    {
      id: "n4-g05",
      pattern: "と / ば / たら / なら",
      meaning: "the four N4 conditionals ('if / when')",
      formation: "V-dict + と · V-ば / A-ければ · V-た + ら · Plain/N + なら",
      whyHard:
        "JLPT N4 LOVES testing which conditional CANNOT precede a command/request (〜てください / 〜ましょう): と and ば (for same-subject action) fail there, while たら handles almost any one-time request.",
      contrastPoint:
        "と: inevitable/automatic (no requests!). ば: general condition/proverb. たら: specific one-time 'if/when' (allows requests). なら: reacting to someone else's topic/plan ('if it's true that...').",
      examples: [
        {
          jp: "この ボタンを {押|お}すと、{音|おと}が {大|おお}きく なります。",
          en: "When you press this button, the sound gets louder (automatic result).",
        },
        {
          jp: "{駅|えき}に {着|つ}いたら、メッセージで {連絡|れんらく}して ください。",
          en: "When you arrive at the station, please contact me by message.",
          note: "と is ungrammatical here because 〜てください is a request!",
        },
        {
          jp: "{京都|きょうと}へ {行|い}く なら、{秋|あき}が いちばん おすすめですよ。",
          en: "If you're going to Kyoto, autumn is the most recommended season.",
        },
      ],
    },
    {
      id: "n4-g06",
      pattern: "〜そう（{様態|ようたい} vs {伝聞|でんぶん}）",
      meaning: "looks like / about to vs I heard that",
      formation: "Appearance: V-stem / A-drop い / なA-stem + そう · Hearsay: Plain form + そうだ",
      whyHard:
        "Identical two kana, completely different grammar and meaning! Look immediately BEFORE そう: V-stem (降りそう) = visual prediction; plain dictionary/past form (降るそう) = hearsay!",
      contrastPoint:
        "おいしそう (looks tasty — I see it!) vs おいしいそう (I heard it's tasty — rumor!). Irregular: いい → よさそう (looks good) vs いいそう (heard it's good).",
      examples: [
        {
          jp: "{空|そら}が {暗|くら}く なって きました。もうすぐ {雨|あめ}が {降|ふ}りそうです。",
          en: "The sky has gotten dark. It looks like it's about to rain soon.",
        },
        {
          jp: "{天気予報|てんきよほう}に よると、{明日|あした}は {雨|あめ}が {降|ふ}るそうです。",
          en: "According to the weather forecast, I hear it will rain tomorrow.",
        },
        {
          jp: "この ケーキは とても おいしそうですね。",
          en: "This cake looks really delicious!",
        },
      ],
    },
    {
      id: "n4-g07",
      pattern: "〜ようだ / 〜らしい / 〜みたいだ",
      meaning: "appears / seems / apparently (evidence source)",
      formation: "Plain + ようだ (Nの/なAな) · Plain + らしい (N/なA direct) · Plain + みたいだ (N/なA direct)",
      whyHard:
        "English blurs all three into 'seems,' yet JLPT differentiates the speaker's basis: ようだ/みたいだ rely on direct sensory observation or intuition, whereas らしい reports indirect information or typical traits.",
      contrastPoint:
        "ようだ (written/formal sensory guess), みたいだ (casual spoken twins of ようだ), らしい (hearsay/reliable source OR 'typical of N': 子供らしい).",
      examples: [
        {
          jp: "{外|そと}の {道|みち}が ぬれて います。{夜中|よなか}に {雨|あめ}が {降|ふ}った ようです。",
          en: "The street outside is wet. It looks like it rained in the middle of the night.",
        },
        {
          jp: "{友達|ともだち}の {話|はなし}では、あの {新|あたら}しい カフェは とても {人気|にんき}がある らしいです。",
          en: "From what my friend said, apparently that new cafe is very popular.",
        },
        {
          jp: "{春|はる}みたいに {暖|あたた}かい {日|ひ}ですね。",
          en: "It's a warm day just like spring, isn't it?",
        },
      ],
    },
    {
      id: "n4-g08",
      pattern: "{敬語|けいご}：{尊敬語|そんけいご} vs {謙譲語|けんじょうご}",
      meaning: "honorific (raises others) vs humble (lowers self)",
      formation: "Special pairs: いらっしゃる vs 参る / おっしゃる vs 申す / なさる vs いたす",
      whyHard:
        "Number-one fatal keigo blunder on N4: saying 先生はもう参りましたか (humbling the teacher!) or 私は来週いらっしゃいます (raising yourself!). ALWAYS check WHO is the subject of the verb.",
      contrastPoint:
        "Subject = Superior/Guest → 尊敬語 (いらっしゃる, おっしゃる, 召し上がる). Subject = Speaker/In-group → 謙譲語 (参る, 申す, いただく).",
      examples: [
        {
          jp: "{部長|ぶちょう}は もう {駅|えき}に いらっしゃいましたか。",
          en: "Has the department manager already arrived at the station?",
        },
        {
          jp: "{明日|あした}の 3{時|じ}に そちらへ {参|まい}ります。",
          en: "I will visit your place at 3 o'clock tomorrow.",
        },
        {
          jp: "{田中|たなか}と {申|もう}します。{先生|せんせい}が おっしゃった {資料|しりょう}を お{持|も}ち しました。",
          en: "My name is Tanaka. I have brought the document that the teacher mentioned.",
        },
      ],
    },
    {
      id: "n4-g09",
      pattern: "〜ことにする vs 〜ことになる",
      meaning: "decide for oneself vs be decided externally",
      formation: "V-dict / V-ない + ことにする / ことになる",
      whyHard:
        "Swapping する and なる changes responsibility completely: 〜ことにする takes personal ownership; 〜ことになる frames the result as an official rule, fate, or group decision.",
      contrastPoint:
        "留学することにしました (I decided to study abroad) vs 留学することになりました (it's been arranged that I'll study abroad).",
      examples: [
        {
          jp: "{今年|ことし}から {毎日|まいにち} 20{分|ぷん} {漢字|かんじ}を {書|か}く ことに しました。",
          en: "Starting this year, I decided to write kanji for 20 minutes every day.",
        },
        {
          jp: "{来月|らいげつ}から {土曜日|どようび}の {練習|れんしゅう}は 2{時間|じかん}に する ことに なりました。",
          en: "Starting next month, it has been decided that Saturday practice will be two hours.",
        },
      ],
    },
    {
      id: "n4-g10",
      pattern: "〜ようにする vs 〜ようになる",
      meaning: "make a conscious effort vs reach a new state/ability",
      formation: "V-dict / V-ない (usually non-volitional for なる) + ようにする / ようになる",
      whyHard:
        "Do NOT confuse with 〜ことにする / 〜ことになる! ことに marks a one-time decision; ように tracks ongoing habit-building (する) or gradual change in ability/state (なる).",
      contrastPoint:
        "毎日走るようにしている (trying to run every day) vs 長く走れるようになった (gradually became able to run long distances).",
      examples: [
        {
          jp: "{夜|よる}は {遅|おそ}くまで スマホを {見|み}ない ように して います。",
          en: "I make an effort not to look at my phone late at night.",
        },
        {
          jp: "{半年|はんとし} {練習|れんしゅう}して、やっと {楽譜|がくふ}を {速|はや}く {読|よ}める ように なりました。",
          en: "After half a year of practice, I finally became able to read sheet music quickly.",
        },
      ],
    },
    {
      id: "n4-g11",
      pattern: "〜のに vs 〜ので vs 〜ために",
      meaning: "unexpected contrast vs soft reason vs explicit purpose",
      formation: "Plain (なAな / Nな) + のに / ので · V-dict / Nの + ために",
      whyHard:
        "They look almost identical visually, differing by one tiny kana (に vs で)! Yet 〜のに signals surprise/regret ('even though'), 〜ので softens a reason ('since'), and 〜ために states a deliberate goal ('in order to').",
      contrastPoint:
        "のに (contrast + emotion — no commands after!) vs ので (polite cause — allows requests) vs ために (purpose — volitional verbs!).",
      examples: [
        {
          jp: "{何度|なんど}も {練習|れんしゅう}したのに、{本番|ほんばん}で {間違|まちが}えて しまいました。",
          en: "Even though I practiced so many times, I ended up making a mistake onstage.",
        },
        {
          jp: "{雨|あめ}が {降|ふ}って いるので、{傘|かさ}を {持|も}って {行|い}って ください。",
          en: "Since it's raining, please take an umbrella with you.",
        },
        {
          jp: "JLPT N4に {合格|ごうかく}する ために、{毎朝|まいあさ} {単語|たんご}を {覚|おぼ}えて います。",
          en: "In order to pass JLPT N4, I memorize vocabulary every morning.",
        },
      ],
    },
    {
      id: "n4-g12",
      pattern: "〜たばかり vs 〜たところ",
      meaning: "subjective 'just' vs literal moment ago",
      formation: "V-た + ばかりだ (ばかり + の + N!) · V-た + ところだ",
      whyHard:
        "JLPT tests duration AND noun modification! You can use 〜たばかり for something that happened months ago if it FEELS recent to you. 〜たところ only works right after the literal moment ends.",
      contrastPoint:
        "3か月前に日本へ来たばかり (feels brand new — OK!) vs 3か月前に来たところ (unnatural!). Also: 買ったばかりの靴 (ばかり+の+N).",
      examples: [
        {
          jp: "{先月|せんげつ} ギターを {始|はじ}めた ばかりなので、まだ {難|むずか}しいです。",
          en: "I only just started guitar last month, so it's still difficult.",
        },
        {
          jp: "すみません、{今|いま} {電車|でんしゃ}が {出|で}た ところなんです。",
          en: "Sorry, the train literally just pulled out right now.",
        },
      ],
    },
  ],
  readings: [
    {
      id: "n4-r01",
      title: "Studio Equipment Rental Notice",
      format: "notice",
      paragraphs: [
        "【{機材|きざい}レンタルの ご{案内|あんない} — スタジオRiNG】",
        "アンプや マイクなどの {機材|きざい}は、{練習|れんしゅう}の {三日前|みっかまえ}までに {受付|うけつけ} または メールで {予約|よやく}して ください。{当日|とうじつ}の {貸|か}し{出|だ}しは、{在庫|ざいこ}が ある {場合|ばあい}だけ {可能|かのう}です。",
        "キャンセル{料|りょう}は、{前日|ぜんじつ}の 18{時|じ}までは {無料|むりょう}です。ただし、それ{以降|いこう}の キャンセルは {料金|りょうきん}の 50%、{当日|とうじつ}の {連絡|れんらく}なしの キャンセルは 100%を お{支払|しはら}い いただきます。",
        "また、{機材|きざい}が {壊|こわ}れて しまった {場合|ばあい}は、ご{自分|じぶん}で {直|なお}そうと せず、すぐに スタッフまで お{知|し}らせ ください。",
      ],
      translation:
        "[Equipment Rental Guide — Studio RiNG] Please reserve equipment such as amps and microphones at the front desk or by email by three days before your practice. Same-day rentals are only possible when stock is available. The cancellation fee is free until 6 p.m. the day before. However, cancellations after that incur 50% of the fee, and same-day no-contact cancellations incur 100%. Also, if equipment ends up breaking, please do not try to fix it yourself; notify the staff immediately.",
      strategyTip:
        "On JLPT notices, circle every pivot word (ただし = 'however') and deadline marker (までに / 以降). Penalty questions almost always hide inside the sentence right after ただし!",
      questions: [
        {
          id: "n4-r01-q1",
          prompt:
            "{練習|れんしゅう}の {前日|ぜんじつ}の 20{時|じ}に キャンセルを {連絡|れんらく}した {場合|ばあい}、キャンセル{料|りょう}は いくらに なりますか。",
          options: [
            "{無料|むりょう}（0%）",
            "{料金|りょうきん}の 50%",
            "{料金|りょうきん}の 100%",
            "{予約|よやく}が できない",
          ],
          correctIndex: 1,
          explanation:
            "Free cancellation ends at 18:00 the day before (前日の18時までは無料). Cancelling at 20:00 the day before falls under それ以降 (after that time), so the fee is 50%.",
        },
        {
          id: "n4-r01-q2",
          prompt:
            "{借|か}りた マイクが {壊|こわ}れた {時|とき}、どう すれば いいですか。",
          options: [
            "{自分|じぶん}で {直|なお}してから {返|かえ}す",
            "{次|つぎ}の {日|ひ}までに {新|あたら}しい ものを {買|か}う",
            "そのままに して すぐに スタッフへ {連絡|れんらく}する",
            "メールで 50%を {払|はら}う",
          ],
          correctIndex: 2,
          explanation:
            "The final paragraph explicitly warns ご自分で直そうとせず、すぐにスタッフまでお知らせください — do not try to repair it yourself, report it to staff immediately.",
        },
      ],
    },
    {
      id: "n4-r02",
      title: "Getting Lost on a New Path",
      format: "essay",
      paragraphs: [
        "{去年|きょねん}の {春|はる}、{私|わたし}は {新|あたら}しい バンドに {入|はい}る ことに しました。{最初|さいしょ}は、みんなと {上手|じょうず}に {合|あ}わせられるか {心配|しんぱい}で、{曲|きょく}の テンポにも なかなか ついて {行|い}けませんでした。",
        "ところが、ある {雨|あめ}の {日|ひ}の {練習|れんしゅう}で、{部長|ぶちょう}が 「{迷子|まいご}に なっても いい。{大事|だいじ}なのは、{止|と}まらないで {前|まえ}に {進|すす}む ことだ」と {言|い}って くれました。",
        "それから {半年|はんとし} たって、{少|すこ}しずつ {自分|じぶん}の {音|おと}が {聴|き}こえる ように なりました。{今|いま}でも {間違|まちが}える ことが あります。しかし、{前|まえ}より {音楽|おんがく}を {楽|たの}しめて いると {思|おも}います。",
      ],
      translation:
        "Last spring, I decided to join a new band. At first, I worried whether I could sync well with everyone, and I just couldn't keep up with the tempo of the songs. However, during one rainy day's practice, the club leader told me, 'It's okay to get lost. What matters is not stopping and moving forward.' Half a year has passed since then, and little by little I've become able to hear my own sound. Even now I still make mistakes. However, I think I'm enjoying music more than before.",
      strategyTip:
        "Watch contrast pivots like ところが and しかし! In short JLPT essays, the author's true conclusion almost always sits right AFTER the final pivot.",
      questions: [
        {
          id: "n4-r02-q1",
          prompt:
            "{筆者|ひっしゃ}は、{最初|さいしょ} どうして {心配|しんぱい}して いましたか。",
          options: [
            "{雨|あめ}の {日|ひ}に {外|そと}へ {出|で}る から",
            "みんなの {演奏|えんそう}や テンポに ついて {行|い}けるか {不安|ふあん}だった から",
            "{半年|はんとし}で バンドを やめる ことに なった から",
            "{自分|じぶん}の ギターが {壊|こわ}れて しまった から",
          ],
          correctIndex: 1,
          explanation:
            "Paragraph 1 states みんなと上手に合わせられるか心配で、曲のテンポにもなかなかついて行けませんでした — worrying about syncing with everyone and keeping up with the tempo.",
        },
        {
          id: "n4-r02-q2",
          prompt:
            "この {文章|ぶんしょう}から {分|わ}かる {筆者|ひっしゃ}の {今|いま}の {気持|きも}ちは どれですか。",
          options: [
            "もう {二度|にど}と {間違|まちが}えない ので、{安心|あんしん}して いる",
            "{練習|れんしゅう}が つらい ので、{一人|ひとり}で {練習|れんしゅう}したい",
            "{間違|まちが}えても、{前|まえ}より {音楽|おんがく}を {楽|たの}しめて いる",
            "{部長|ぶちょう}の {言葉|ことば}が {難|むずか}しくて {分|わ}からなかった",
          ],
          correctIndex: 2,
          explanation:
            "After しかし in the final sentence, the author writes 前より音楽を楽しめていると思います — still making mistakes, yet enjoying music more than before.",
        },
      ],
    },
    {
      id: "n4-r03",
      title: "Club Schedule Coordination Email",
      format: "email",
      paragraphs: [
        "{高橋|たかはし} {先生|せんせい}　いつも お{世話|せわ}に なって おります。{音楽部|おんがくぶ}の {佐藤|さとう}と {申|もう}します。",
        "{来週|らいしゅう}の {土曜日|どようび}の {発表会|はっぴょうかい}ですが、{会場|かいじょう}の {予約|よやく}が 14{時|じ}からに {変更|へんこう}に なりました。そのため、{部員|ぶいん}は 13{時|じ}までに {集合|しゅうごう}する ことに なりました。",
        "{当日|とうじつ}は、{私|わたし}が {前|まえ}の {日|ひ}までに {楽譜|がくふ}を コピーして おきます。{先生|せんせい}は 13{時|じ} 30{分|ぷん}ごろに {会場|かいじょう}へ いらっしゃって いただけますか。よろしく お{願|ねが}い いたします。",
      ],
      translation:
        "Professor Takahashi, thank you always for your support. My name is Sato from the Music Club. Regarding next Saturday's recital, the venue reservation has been changed to start at 2 p.m. Because of that, it has been decided that club members will gather by 1 p.m. For the event day, I will copy the sheet music in advance by the day before. Could you please come to the venue around 1:30 p.m.? Thank you very much.",
      strategyTip:
        "In keigo emails, immediately separate WHO does what: humble verbs (申します, お願いいたします) mark the student's actions, while honorific いらっしゃって marks the teacher's action!",
      questions: [
        {
          id: "n4-r03-q1",
          prompt:
            "{部員|ぶいん}たちは {来週|らいしゅう}の {土曜日|どようび}に {何時|なんじ}までに {集|あつ}まらなければ なりませんか。",
          options: [
            "12{時|じ} 30{分|ぷん}",
            "13{時|じ}",
            "13{時|じ} 30{分|ぷん}",
            "14{時|じ}",
          ],
          correctIndex: 1,
          explanation:
            "Don't get trapped by 14:00 (venue reservation start) or 13:30 (when the teacher arrives)! The email states 部員は13時までに集合することになりました.",
        },
        {
          id: "n4-r03-q2",
          prompt:
            "{前|まえ}の {日|ひ}までに {誰|だれ}が {楽譜|がくふ}を {準備|じゅんび}しますか。",
          options: [
            "{佐藤|さとう}さん（メールを {書|か}いた {人|ひと}）",
            "{高橋|たかはし} {先生|せんせい}",
            "{会場|かいじょう}の スタッフ",
            "{全員|ぜんいん}が {自分|じぶん}で {コピー|こぴー}する",
          ],
          correctIndex: 0,
          explanation:
            "Sato writes 私が前の日までに楽譜をコピーしておきます — using 〜ておく to show advance preparation by Sato before recital day.",
        },
      ],
    },
  ],
  drills: [
    {
      id: "n4-d01",
      kind: "kanji",
      prompt: "Choose the correct reading for the underlined-style target kanji: 八百屋",
      sentence: "{駅|えき}の {近|ちか}くにある 八百屋 で {野菜|やさい}を {買|か}いました。",
      options: ["はっぴゃくや", "やおや", "はちびゃくや", "やっぴゃくや"],
      correctIndex: 1,
      explanation:
        "Classic N4 ateji trap! Standalone 八百 is はっぴゃく (800), but 八百屋 (greengrocer / produce shop) is always read やおや.",
    },
    {
      id: "n4-d02",
      kind: "kanji",
      prompt: "Choose the correct kanji to complete the sentence.",
      sentence: "{改札|かいさつ}の {前|まえ}で 10{分|ぷん} （　）って ください。",
      options: ["持", "時", "待", "特"],
      correctIndex: 2,
      explanation:
        "Look at the leftmost radical: 待 has 彳 (street/step) meaning 'wait' (まつ). 持 has 扌 (hand) meaning 'hold' (もつ).",
    },
    {
      id: "n4-d03",
      kind: "kanji",
      prompt: "Choose the everyday N4 reading for the word 梅雨.",
      sentence: "{今年|ことし}の 梅雨 は {雨|あめ}が {多|おお}いですね。",
      options: ["つゆ", "うめあめ", "ばいう", "めいう"],
      correctIndex: 0,
      explanation:
        "In everyday usage and N4 kanji reading drills, 梅雨 (rainy season) takes the ateji reading つゆ.",
    },
    {
      id: "n4-d04",
      kind: "vocab",
      prompt: "Choose the verb that correctly matches the particle が.",
      sentence: "{走|はし}った {時|とき}、ポケットから {財布|さいふ}が （　）。",
      options: [
        "{落|お}としました",
        "{落|お}ちました",
        "{落|お}とさせました",
        "{落|お}として ありました",
      ],
      correctIndex: 1,
      explanation:
        "The particle が marks the subject undergoing an event, so you must pick the intransitive verb 落ちました (おちました, 'fell out'). 落としました (おとしました) requires を!",
    },
    {
      id: "n4-d05",
      kind: "vocab",
      prompt: "Choose the verb that correctly matches the particle を.",
      sentence: "{開演|かいえん}の {前|まえ}に、{机|つくえ}の {上|うえ}に チケットを （　）。",
      options: [
        "{並|なら}びました",
        "{並|なら}ばりました",
        "{並|なら}べました",
        "{並|なら}んで おきました",
      ],
      correctIndex: 2,
      explanation:
        "The particle を marks a direct object arranged by a person, so you need the transitive verb 並べました (ならべました, 'lined up'). 並ぶ (ならぶ) is intransitive ('stand in line').",
    },
    {
      id: "n4-d06",
      kind: "vocab",
      prompt: "Choose the adverb that naturally pairs with the negative verb.",
      sentence: "{駅|えき}の {前|まえ}で 30{分|ぷん} {待|ま}ったのに、バスが （　） {来|き}ませんでした。",
      options: ["すっかり", "やっと", "ちょうど", "なかなか"],
      correctIndex: 3,
      explanation:
        "なかなか pairs with negative verbs to mean 'not easily / just wouldn't' (バスがなかなか来ませんでした). やっと and すっかり pair with affirmative verbs.",
    },
    {
      id: "n4-d07",
      kind: "grammar",
      prompt: "Choose the correct giving/receiving form when a senior helps YOU.",
      sentence: "{難|むずか}しい コードを {先輩|せんぱい}が {私|わたし}に {教|おし}えて （　）。",
      options: ["あげました", "くれました", "もらいました", "おきました"],
      correctIndex: 1,
      explanation:
        "先輩 is the giver (marked by が) and 私 is the receiver (marked by に), so the camera stays on the speaker's side with くれました. もらいました would require 私 as subject and 先輩に.",
    },
    {
      id: "n4-d08",
      kind: "grammar",
      prompt: "Choose the correct form before hearsay そうです.",
      sentence: "{天気予報|てんきよほう}に よると、{明日|あした}は {雨|あめ}が （　）そうです。",
      options: ["{降|ふ}り", "{降|ふ}って", "{降|ふ}れば", "{降|ふ}る"],
      correctIndex: 3,
      explanation:
        "Because 天気予報によると marks hearsay ('I heard that...'), そう must attach to the plain form 降る (ふる). V-stem 降りそう (ふりそう) means visual appearance ('looks like it's about to rain').",
    },
    {
      id: "n4-d09",
      kind: "grammar",
      prompt: "Choose the correct keigo verb when asking about your teacher.",
      sentence: "{先生|せんせい}は もう {駅|えき}に （　）か。",
      options: [
        "{参|まい}りました",
        "いらっしゃいました",
        "{申|もう}しました",
        "いたしました",
      ],
      correctIndex: 1,
      explanation:
        "The subject is 先生, so you must use honorific (尊敬語) いらっしゃいました. 参る, 申す, and いたす are humble verbs (謙譲語) — using them for a teacher is a classic N4 error!",
    },
    {
      id: "n4-d10",
      kind: "star-order",
      prompt: "Arrange the 4 pieces in order and choose the piece that goes in the ★ slot.",
      sentence: "{兄|あに}に ＿ ＿ ★ ＿ しまいました。",
      options: ["{貸|か}して", "{壊|こわ}されて", "いた", "{時計|とけい}を"],
      correctIndex: 3,
      explanation:
        "Unique order: 貸して (1) → いた (2) → 時計を (3 ★) → 壊されて (4). Full sentence: 「兄に 貸していた 時計を 壊されて しまいました。」 (I had the watch I lent my older brother broken by him.)",
    },
    {
      id: "n4-d11",
      kind: "star-order",
      prompt: "Arrange the 4 pieces in order and choose the piece that goes in the ★ slot.",
      sentence: "{明日|あした}の {練習|れんしゅう}は ＿ ＿ ★ ＿ ことに なりました。",
      options: ["{雨|あめ}", "なので", "する", "{中止|ちゅうし}に"],
      correctIndex: 3,
      explanation:
        "Unique order: 雨 (1) → なので (2) → 中止に (3 ★) → する (4). Full sentence: 「明日の 練習は 雨なので 中止にする ことに なりました。」",
    },
    {
      id: "n4-d12",
      kind: "star-order",
      prompt: "Arrange the 4 pieces in order and choose the piece that goes in the ★ slot.",
      sentence: "{昨日|きのう} {買|か}った ＿ ＿ ★ ＿ {壊|こわ}れて しまいました。",
      options: ["ばかり", "{眼鏡|めがね}", "が", "の"],
      correctIndex: 1,
      explanation:
        "Unique order: ばかり (1) → の (2) → 眼鏡 (3 ★) → が (4). Full sentence: 「昨日 買った ばかりの 眼鏡が 壊れて しまいました。」 (Notice ばかり + の links to a noun!)",
    },
  ],
};
