// ============================================================
// AssetPoly v2.0 — 50+ 角色專屬與隨機事件池 + 時代詞綴 + 機率開獎系統
// ============================================================
window.EVENT_LIBRARY = (function () {
  // ---- 6 種每局隨機「時代詞綴」 ----
  const WORLD_MODIFIERS = [
    {
      id: 'ai_boom',
      icon: '🤖',
      name: 'AI 黃金浪潮',
      short: '股市年化 +0.8%・波動加大',
      desc: '科技生產力爆發！股票長期報酬多 +0.8%，但震盪時的心理壓力也稍微升高。',
      stockBonus: 0.008,
      cashRateBonus: 0,
      divBonus: 0,
      expenseMult: 1.0,
      happyDrainMult: 1.15
    },
    {
      id: 'warm_inflation',
      icon: '🔥',
      name: '通膨小怪獸',
      short: '突發支出 +18%・考驗水桶',
      desc: '物價上漲特別有感！突發事件支出增加 18%，但守住定存牆就能安心扛過去。',
      stockBonus: 0.002,
      cashRateBonus: 0.004,
      divBonus: 0,
      expenseMult: 1.18,
      happyDrainMult: 1.1
    },
    {
      id: 'fx_coaster',
      icon: '💱',
      name: '匯率雲霄飛車',
      short: '機會與命運浮動更刺激',
      desc: '美元與台幣匯率大幅擺盪！事件金額與運氣開獎的幅度都變得更刺激。',
      stockBonus: 0.003,
      cashRateBonus: 0,
      divBonus: 0,
      expenseMult: 1.05,
      happyDrainMult: 1.05,
      rewardBoost: 1.25
    },
    {
      id: 'slow_life',
      icon: '🧘',
      name: '慢活高幸福時代',
      short: '心情更穩・幸福折損 -25%',
      desc: '心態超佛系！遇到市場下跌或生活壓力時，幸福度扣減減少 25%。',
      stockBonus: 0,
      cashRateBonus: 0,
      divBonus: 0,
      expenseMult: 0.92,
      happyDrainMult: 0.75
    },
    {
      id: 'div_harvest',
      icon: '💎',
      name: '配息豐收紀元',
      short: '自然現金息 +0.35%',
      desc: '企業獲利大方發股利！自然現金息率額外 +0.35%，空頭水桶消耗更慢。',
      stockBonus: 0.002,
      cashRateBonus: 0.002,
      divBonus: 0.0035,
      expenseMult: 1.0,
      happyDrainMult: 0.95
    },
    {
      id: 'iron_shield',
      icon: '🛡️',
      name: '高利定存防禦年',
      short: '定存利率提升至 2.2%',
      desc: '銀行定存利率小幅走高！台幣定存牆利息來到 2.2%，築牆報酬更甜。',
      stockBonus: 0,
      cashRateBonus: 0.007,
      divBonus: 0,
      expenseMult: 1.0,
      happyDrainMult: 0.9
    }
  ];

  // =========================================================================
  // 事件池結構：
  // id: 唯一代碼 (寫入探索圖鑑)
  // chapter: 1 | 2 | 0 (0=兩章皆可)
  // roles: ['merged','wife','husband'] (限定哪些視角會抽到)
  // tileKind: 'event' | 'chance' | 'fate' | 'dream' | 'bonus'
  // minProgress / maxProgress: 0..1 (出現時間區間)
  // scenarios: 可選，限定某些難度情境更容易抽到
  // choices: 選項陣列 (實際彈出時會隨機洗牌，且每個選項支援 gamble 機率開獎!)
  // =========================================================================
  const POOL = [
    // ==================== 💑 夫妻合體專屬 (Ch.1) ====================
    {
      id: 'm_c1_highdiv',
      chapter: 1, roles: ['merged'], tileKind: 'event',
      badge: '親戚聚餐考驗', icon: '💸',
      title: '親戚神秘推薦「月月配 10% 神股」！',
      desc: '聚餐時親戚大喊：「買 0050 跟存定存太慢了啦，All-in 高股息每個月領現金才爽！」你們倆對看一眼，決定？',
      choices: [
        {
          title: '微笑點頭，回家繼續照 V8 全球市值型走',
          hint: '紀律 +1・長期複利加成 +1.5%・幸福 +4',
          effect: { discipline: 1, happy: 4, equityBonus: 1.015 },
          toast: '👍 V8 早就把高股息陷阱拿掉了，總報酬才是王道！', toastType: 'good'
        },
        {
          title: '拿出一小筆預算買來體驗領息感',
          hint: '短期開心 +5，但多繳股息稅且少賺一點 (-15萬)',
          effect: { discipline: -1, happy: 5, cashDelta: -15 },
          toast: '😅 領了股息卻賺股息賠價差，還被扣健保費，學到一課！', toastType: 'warn'
        },
        {
          title: '🎲 跟親戚打賭 3 年績效誰贏！',
          hint: '🎲 75% 市值型大勝贏一頓頂級和牛 / 25% 短期輸面子',
          gamble: {
            chance: 0.75,
            win:  { discipline: 1, happy: 11, cashDelta: 12, toast: '🥩 骰出大勝！3年後親戚乖乖請吃高級和牛，老婆笑翻！', toastType: 'good' },
            lose: { discipline: 0, happy: -4, cashDelta: -8, toast: '🍜 短期剛好碰到高股息噴發，只好先請親戚吃拉麵！', toastType: 'warn' }
          }
        }
      ]
    },
    {
      id: 'm_c1_crash',
      chapter: 1, roles: ['merged'], tileKind: 'fate',
      badge: '股災突襲考驗', icon: '⛈️',
      title: '新聞頭條：「台美股同步跳水 -22%！」',
      desc: '打開 App 一片綠油油，帳面蒸發了幾十萬！老公盯著美股、老婆盯著台股，現在要怎麼做？',
      choices: [
        {
          title: '兩人擊掌！關掉 App 逢低照 V8 計畫買進',
          hint: '撿便宜籌碼 (股票 +4.2%)・紀律 +1・壓力微增 (幸福 -2)',
          effect: { discipline: 1, happy: -2, equityBonus: 1.042 },
          toast: '🌟 百貨週年慶打 78 折掃貨！反彈時獲利超驚人！', toastType: 'good'
        },
        {
          title: '先去吃一頓舒壓大餐，今年減半扣款壓壓驚',
          hint: '心情回暖 (幸福 +6)，但少撿一半便宜 (-2.5% 股票)',
          effect: { discipline: -1, happy: 6, equityBonus: 0.975 },
          toast: '🍲 吃飽心情好多了，只是少撿了一波超便宜的股票！', toastType: 'info'
        },
        {
          title: '恐慌賣掉 15% 股票轉現金避險',
          hint: '賣在阿呆谷・紀律 -2・幸福 -7',
          effect: { discipline: -2, happy: -7, panicSell: 0.12 },
          toast: '😱 剛賣完股市就強彈，夫妻倆決定以後絕不恐慌賣股！', toastType: 'warn'
        }
      ]
    },
    {
      id: 'm_c1_europe',
      chapter: 1, roles: ['merged'], tileKind: 'dream',
      badge: '結婚紀念圓夢', icon: '✈️',
      title: '結婚紀念日：夢想中的歐洲 14 天蜜月！',
      desc: '辛苦存錢這麼多年，老婆眼睛發亮說：「趁現在腳力好，我們去瑞士＋義大利重度蜜月好不好？」',
      choices: [
        {
          title: '出發！回憶無價，直接刷歐洲精緻行程',
          hint: '支出 -28 萬・夫妻幸福度狂飆 +16 ❤️',
          effect: { happy: 16, cashDelta: -28 },
          toast: '🏔️ 在阿爾卑斯山下牽手拍照！老婆說理財變得更有動力了！', toastType: 'good'
        },
        {
          title: '改去沖繩＋北海道 6 天，省下 18 萬加碼 ETF',
          hint: '幸福 +7・股票額外 +18 萬',
          effect: { discipline: 1, happy: 7, equityDelta: 18 },
          toast: '🍣 既玩得開心又兼顧複利，高 CP 值夫妻小旅行！', toastType: 'good'
        },
        {
          title: '退休前通通不准花錢出國！',
          hint: '省下 +12 萬定存，但幸福度暴跌 -13 💔',
          effect: { happy: -13, cashDelta: 12 },
          toast: '🌧️ 老婆嘟嘴一整個月…理財不能過得像苦行僧喔！', toastType: 'warn'
        }
      ]
    },
    {
      id: 'm_c1_renovate',
      chapter: 1, roles: ['merged'], tileKind: 'fate',
      badge: '居家突發支出', icon: '🛋️',
      title: '家裡冷氣＋冰箱＋洗衣機約好一起罷工！',
      desc: '屋漏偏逢連夜雨，三大家電同時壽終正寢，設計師朋友還順便推坑「要不要順手全室微翻修？」',
      choices: [
        {
          title: '只換一級省電家電，守住今年投資預算',
          hint: '支出 -14 萬・實用穩健 (幸福 +2)',
          effect: { discipline: 1, happy: 2, cashDelta: -14 },
          toast: '❄️ 新冷氣又涼又省電費，完全沒打亂退休節奏！', toastType: 'good'
        },
        {
          title: '趁機升級質感家居＋洗碗機，解放夫妻雙手！',
          hint: '支出 -32 萬・家事零吵架 幸福度 +14 ❤️',
          effect: { happy: 14, cashDelta: -32 },
          toast: '✨ 買了洗碗機後夫妻吵架次數直接歸零，超值投資！', toastType: 'good'
        },
        {
          title: '🎲 找水電師傅碰運氣修修看省大錢',
          hint: '🎲 60% 花 4 萬神修復省大錢 / 40% 修不好多花 20 萬',
          gamble: {
            chance: 0.60,
            win:  { happy: 6, cashDelta: -4,  toast: '🔧 老師傅妙手回春！只花 4 萬就通通復活，省下大筆預算！', toastType: 'good' },
            lose: { happy: -6, cashDelta: -20, toast: '💨 修完三天又冒煙，最後還是得買新的，多花了一筆檢修費…', toastType: 'warn' }
          }
        }
      ]
    },
    {
      id: 'm_c1_bonus',
      chapter: 1, roles: ['merged'], tileKind: 'chance',
      badge: '意外大紅包', icon: '🎁',
      title: '雙雙領到超額績效獎金＋35 萬！',
      desc: '今年兩人工作表現亮眼，年底帳戶意外多出一筆 35 萬獎金！這筆天降橫財要怎麼分配？',
      choices: [
        {
          title: '25 萬塞進台幣定存牆 ＋ 10 萬泡頂級溫泉慶功',
          hint: '現金牆 +25 萬・幸福度 +10 ❤️',
          effect: { discipline: 1, happy: 10, cashDelta: 25 },
          toast: '♨️ 又存到防禦現金牆又有儀式感，完美平衡！', toastType: 'good'
        },
        {
          title: '35 萬全數梭哈全球 ETF 加速滾雪球！',
          hint: '股票 +35 萬・但略微壓抑 (幸福 -3)',
          effect: { discipline: 1, happy: -3, equityDelta: 35 },
          toast: '🚀 複利引擎瞬間加滿油，資產又往前衝了一大步！', toastType: 'info'
        },
        {
          title: '一半買夢想已久的咖啡機與裝備，一半存起來',
          hint: '現金牆 +15 萬・幸福度 +12 ❤️',
          effect: { happy: 12, cashDelta: 15 },
          toast: '☕ 每天早上在家喝手沖咖啡，幸福感天天加分！', toastType: 'good'
        }
      ]
    },
    {
      id: 'm_c1_wall_quiz',
      chapter: 1, roles: ['merged'], tileKind: 'event',
      badge: '築牆關鍵時刻', icon: '🧱',
      title: '退休前開始築「台幣定存牆」，要堅持嗎？',
      desc: '看著股市一路創高，朋友笑說：「定存才 1.5% 根本浪費錢，幹嘛不繼續全壓股票？」你們怎麼看？',
      choices: [
        {
          title: '堅定築牆！這可是退休遇股災的「免賣股保命水桶」',
          hint: '定存牆額外 +28 萬・紀律 +1・安心感 (幸福 +6)',
          effect: { discipline: 1, happy: 6, cashDelta: 28 },
          toast: '🛡️ 內行！退休後只要有這個水桶，大跌 30% 也能安心睡覺！', toastType: 'good'
        },
        {
          title: '偷把一半現金牆拿去追高買成長股！',
          hint: '🎲 55% 搭上末升段賺 +45萬 / 45% 套牢少 35萬現金牆',
          gamble: {
            chance: 0.55,
            win:  { discipline: -1, happy: 6, equityDelta: 45, cashDelta: -20, toast: '🔥 運氣超好搭上大牛市末升段！但水桶稍微變薄囉！', toastType: 'info' },
            lose: { discipline: -2, happy: -9, cashDelta: -35, toast: '💥 追高立刻碰到修正，平白損耗了寶貴的退休防護牆！', toastType: 'warn' }
          }
        }
      ]
    },

    // ==================== 👩 老婆獨立專屬 (Ch.1) ====================
    {
      id: 'w_c1_009826',
      chapter: 1, roles: ['wife'], tileKind: 'event',
      badge: '台股免稅秘密武器', icon: '💜',
      title: '解鎖 009826！單一台股戶買進全世界',
      desc: '不用開複雜的海外券商，只要在原本台股戶頭買入「貝萊德累積型全球 ETF (009826)」，還能免配息所得稅與 2.11% 二代健保補充保費！',
      choices: [
        {
          title: '太聰明了！把省下的股息稅全數滾進複利',
          hint: '節稅紅利加成 (股票 +2.8%)・紀律 +1・幸福 +7',
          effect: { discipline: 1, happy: 7, equityBonus: 1.028 },
          toast: '💜 簡直是懶人理財神器！零二代健保＋全球分散一次搞定！', toastType: 'good'
        },
        {
          title: '把省下來的稅金拿去預約貴婦 SPA 犒賞自己',
          hint: '幸福度 +12 ❤️・維持原本投資進度',
          effect: { discipline: 0, happy: 12 },
          toast: '💆‍♀️ 懂得理財又懂得愛自己，這才是獨立女子的最高境界！', toastType: 'good'
        }
      ]
    },
    {
      id: 'w_c1_bestie_shop',
      chapter: 1, roles: ['wife'], tileKind: 'dream',
      badge: '閨蜜週年慶誘惑', icon: '🛍️',
      title: '百貨週年慶＋閨蜜歐洲代購精品包連線！',
      desc: '閨蜜群組狂洗版：「這顆經典包台灣排隊要等兩年，歐洲退稅現省三萬，不買對不起自己！」',
      choices: [
        {
          title: '克制衝動！把這筆錢轉成 0050 零股買下來',
          hint: '股票 +18 萬・紀律 +1・有點小遺憾 (幸福 -3)',
          effect: { discipline: 1, happy: -3, equityDelta: 18 },
          toast: '📈 10年後這筆 0050 能買回三顆包，妳太有遠見了！', toastType: 'good'
        },
        {
          title: '今年績效超好，買一顆犒賞努力的自己！',
          hint: '支出 -18 萬・快樂指數破表 (幸福 +15 ❤️)',
          effect: { happy: 15, cashDelta: -18 },
          toast: '👜 背上新包走在路上都在發光！心情大好工作更有衝勁！', toastType: 'good'
        },
        {
          title: '🎲 跟閨蜜一起抽限量福袋＋滿額抽獎',
          hint: '🎲 50% 抽中超值精品爽賺 / 50% 抽到用不到的周邊',
          gamble: {
            chance: 0.50,
            win:  { happy: 14, cashDelta: 5,  toast: '✨ 歐皇附體！竟抽中頭獎禮券，零元換到夢幻包！', toastType: 'good' },
            lose: { happy: -3, cashDelta: -10, toast: '😅 抽到一堆過季小香水…還是買 ETF 比較實在！', toastType: 'warn' }
          }
        }
      ]
    },
    {
      id: 'w_c1_solotrip',
      chapter: 1, roles: ['wife'], tileKind: 'dream',
      badge: '女子獨旅充電', icon: '🌸',
      title: '京都賞櫻 7 天女子獨旅！',
      desc: '工作連軸轉了一整年好累喔！突然好想一個人飛去京都穿和服、喝抹茶、放空一週！',
      choices: [
        {
          title: '立刻訂機票！用今年 0050 配息贊助自己去充電',
          hint: '支出 -12 萬・幸福度 +15 ❤️',
          effect: { happy: 15, cashDelta: -12 },
          toast: '🌸 用 0050 的股息請自己喝京都抹茶，這就是資產幫妳打工的感覺！', toastType: 'good'
        },
        {
          title: '改去花東看海放空 3 天，把旅費差額存進定存牆',
          hint: '定存牆 +10 萬・幸福度 +7',
          effect: { discipline: 1, happy: 7, cashDelta: 10 },
          toast: '🌊 太平洋海風超療癒，荷包也變得更厚實！', toastType: 'good'
        }
      ]
    },
    {
      id: 'w_c1_tw_rally',
      chapter: 1, roles: ['wife'], tileKind: 'chance',
      badge: '台股權值噴發', icon: '🚀',
      title: '護國神山法說會爆表，0050 單月狂漲！',
      desc: '台股權值股氣勢如虹，妳手上的 0050 帳面獲利飆高！同事在茶水間問妳：「漲這麼多了要不要先獲利了結？」',
      choices: [
        {
          title: '一張不賣！讓市值型 ETF 繼續幫我自動換股長大',
          hint: '紀律 +1・股票額外成長 +3.5%・幸福 +5',
          effect: { discipline: 1, happy: 5, equityBonus: 1.035 },
          toast: '👑 賣掉好資產只會買不回來！穩抱 0050 就是最強女戰神！', toastType: 'good'
        },
        {
          title: '先賣出一小部分鎖定獲利轉進台幣定存牆',
          hint: '現金牆 +22 萬・安心感 +4（少賺一點後續漲幅）',
          effect: { happy: 4, cashDelta: 22, equityBonus: 0.985 },
          toast: '🛡️ 提早加厚台幣定存牆，睡覺超安穩！', toastType: 'info'
        }
      ]
    },
    {
      id: 'w_c1_beauty',
      chapter: 1, roles: ['wife'], tileKind: 'fate',
      badge: '輕熟女保養投資', icon: '✨',
      title: '閨蜜開團年度醫美＋皮拉提斯私人課！',
      desc: '過了 45 歲體力與膠原蛋白流失有感，閨蜜揪團報名私人皮拉提斯＋年度保養方案，要跟團嗎？',
      choices: [
        {
          title: '報名皮拉提斯練核心肌力！健康最划算',
          hint: '支出 -10 萬・體力與心情滿滿 (幸福 +11 ❤️)',
          effect: { happy: 11, cashDelta: -10 },
          toast: '💪 練出超棒體態與肩頸放鬆，為未來 30 年退休環遊世界打底！', toastType: 'good'
        },
        {
          title: '全套頂級方案直接刷下去，凍齡無價！',
          hint: '支出 -24 萬・自信爆棚 (幸福 +16 ❤️)',
          effect: { happy: 16, cashDelta: -24 },
          toast: '✨ 聚會大家都問妳怎麼逆齡生長，錢花得超開心！', toastType: 'good'
        },
        {
          title: '跟著 YouTube 居家運動，省下費用買 009826',
          hint: '股票 +12 萬・紀律 +1・需要靠毅力 (幸福 +2)',
          effect: { discipline: 1, happy: 2, equityDelta: 12 },
          toast: '🧘 省錢又自律，這份毅力簡直無人能敵！', toastType: 'good'
        }
      ]
    },

    // ==================== 👨 老公獨立專屬 (Ch.1) ====================
    {
      id: 'h_c1_fx_dip',
      chapter: 1, roles: ['husband'], tileKind: 'chance',
      badge: '美元匯率甜美價', icon: '💵',
      title: '美元匯率急貶！換匯買 VOO / VT 的黃金窗口',
      desc: '新台幣突然強升，換美元比平常便宜了快 5%！海外券商剛好要進場，你決定？',
      choices: [
        {
          title: '分批換匯加碼美股，鎖定超甜匯率成本！',
          hint: '股票成長 +3.2%・紀律 +1・成就感 (幸福 +6)',
          effect: { discipline: 1, happy: 6, equityBonus: 1.032 },
          toast: '💵 匯率跟股價雙重打折，美股投資人的小確幸！', toastType: 'good'
        },
        {
          title: '🎲 賭它會再更便宜，先全額等下個月才換',
          hint: '🎲 45% 再便宜 3% 多賺 +25萬 / 55% 反彈貴回來少 15萬',
          gamble: {
            chance: 0.45,
            win:  { happy: 10, equityDelta: 25, toast: '🎯 神準抄底匯率！換到今年最低點，爽度破表！', toastType: 'good' },
            lose: { happy: -5, cashDelta: -15,  toast: '😅 匯率瞬間反彈回去，早知道乖乖分批換了…', toastType: 'warn' }
          }
        }
      ]
    },
    {
      id: 'h_c1_night_watch',
      chapter: 1, roles: ['husband'], tileKind: 'fate',
      badge: '美股深夜考驗', icon: '🌙',
      title: '聯準會深夜 2 點開會，美股劇烈震盪！',
      desc: '手上的 VOO/VT 上沖下洗，投資群組半夜叮咚響不停。明天還要上班，你要熬夜盯盤嗎？',
      choices: [
        {
          title: '手機開飛航直接睡覺！指數投資人不怕短線噪音',
          hint: '睡飽精神超好 (幸福 +9)・紀律 +1・資產穩健 +1.5%',
          effect: { discipline: 1, happy: 9, equityBonus: 1.015 },
          toast: '😴 一覺醒來發現美股早就 V 轉收紅，睡覺就是最強策略！', toastType: 'good'
        },
        {
          title: '泡濃咖啡盯盤到凌晨 4 點還亂殺進殺出',
          hint: '隔天爆肝 (幸福 -10)・手癢多付手續費與滑價 (-12萬)',
          effect: { discipline: -2, happy: -10, cashDelta: -12 },
          toast: '😵 盯了一整晚還賣飛，發誓以後只買 VOO/VT 安心睡！', toastType: 'warn'
        }
      ]
    },
    {
      id: 'h_c1_boy_toy',
      chapter: 1, roles: ['husband'], tileKind: 'dream',
      badge: '男人的夢想誘惑', icon: '🏍️',
      title: '夢想清單降價：頂級全片幅相機／重機／電競座艙！',
      desc: '觀望三年的男人夢想玩具突然出限量版，好兄弟在旁邊狂拱：「男人四十歲不買，要等八十歲才玩嗎？」',
      choices: [
        {
          title: '趁年輕體力好圓夢！從年度閒錢撥一筆入手',
          hint: '支出 -20 萬・快樂值大爆衝 (幸福 +15 ❤️)',
          effect: { happy: 15, cashDelta: -20 },
          toast: '📸 拿到手那刻笑得像大男孩！工作賺錢的動力瞬間滿格！', toastType: 'good'
        },
        {
          title: '改買二手高 CP 值款，省下 12 萬加碼 VT 封倉！',
          hint: '股票 +12 萬・幸福度 +8（精明雙贏）',
          effect: { discipline: 1, happy: 8, equityDelta: 12 },
          toast: '😎 既玩到夢想裝備又沒傷到複利，真・理財老司機！', toastType: 'good'
        },
        {
          title: '咬牙忍痛放棄，全部拿去加厚台幣定存牆',
          hint: '定存牆 +16 萬・紀律 +1・心裡有點癢 (幸福 -5)',
          effect: { discipline: 1, happy: -5, cashDelta: 16 },
          toast: '🧱 定存牆變超厚！退休後再買更帥的給自己！', toastType: 'info'
        }
      ]
    },
    {
      id: 'h_c1_vt_global',
      chapter: 1, roles: ['husband'], tileKind: 'event',
      badge: '美股封倉策略', icon: '🌎',
      title: 'VOO 封頂後轉進 VT：為何不只壓美國？',
      desc: '身邊科技股大賺的朋友笑說：「全押美股或科技股賺比較快，幹嘛轉進全世界股票 VT？」你的判斷是？',
      choices: [
        {
          title: '防範單一國家失落十年！VT 幫我買下全球 9,000 家企業',
          hint: '全球分散護城河 (股票 +2.5%)・紀律 +1・安心感 +6',
          effect: { discipline: 1, happy: 6, equityBonus: 1.025 },
          toast: '🌎 哪個國家未來 30 年稱霸都逃不出你的 VT 網羅！', toastType: 'good'
        },
        {
          title: '🎲 忍不住抽一小筆資金去衝單一熱門 AI 飆股',
          hint: '🎲 50% 暴衝大賺 +38萬 / 50% 腰斬虧掉 -24萬',
          gamble: {
            chance: 0.50,
            win:  { happy: 10, equityDelta: 38, toast: '🚀 運氣爆棚！抓到一波主升段立刻獲利了結回 VT！', toastType: 'good' },
            lose: { discipline: -1, happy: -8, equityDelta: -24, toast: '📉 追高慘被割韭菜，還是乖乖買大盤 VT 最穩！', toastType: 'warn' }
          }
        }
      ]
    },

    // ==================== 🌍 共通大富翁特殊格 (機會 / 命運 / 圓夢 / 複利) ====================
    {
      id: 'any_c1_side_income',
      chapter: 1, roles: ['merged', 'wife', 'husband'], tileKind: 'chance',
      badge: '❓ 機會格・斜槓紅利', icon: '💡',
      title: '專業受邀演講／顧問專案，多賺一筆外快！',
      desc: '累積多年的專業口碑發酵，突然接到一筆輕鬆又高薪的短期專案，淨賺 18 萬！',
      choices: [
        {
          title: '直接全額灌進定存現金牆，加速築牆！',
          hint: '定存牆 +18 萬・幸福 +4',
          effect: { discipline: 1, happy: 4, cashDelta: 18 },
          toast: '🛡️ 現金防護牆又多蓋了一層磚！', toastType: 'good'
        },
        {
          title: '10 萬買全球 ETF ＋ 8 萬吃頂級大餐慶祝',
          hint: '股票 +10 萬・幸福 +10 ❤️',
          effect: { happy: 10, equityDelta: 10 },
          toast: '🦞 邊吃龍蝦邊看資產創新高，太幸福啦！', toastType: 'good'
        }
      ]
    },
    {
      id: 'any_c1_tax_refund',
      chapter: 1, roles: ['merged', 'wife', 'husband'], tileKind: 'bonus',
      badge: '💎 複利格・節稅小確幸', icon: '🧾',
      title: '報稅季驚喜：善用扣除額意外退稅！',
      desc: '今年精準規劃列舉與免稅額，報稅完竟收到一筆退稅＋股息再投入小驚喜！',
      choices: [
        {
          title: '退稅金自動再投入複利雪球！',
          hint: '股票 +15 萬・幸福 +5',
          effect: { discipline: 1, happy: 5, equityDelta: 15 },
          toast: '❄️ 每一塊退稅丟進複利，十年後都變好幾倍！', toastType: 'good'
        },
        {
          title: '拿去買張好床墊，每天多睡一小時好覺',
          hint: '幸福度 +11 ❤️・健康加分',
          effect: { happy: 11 },
          toast: '🛏️ 睡眠品質大提升，神清氣爽迎向每一年！', toastType: 'good'
        }
      ]
    },
    {
      id: 'any_c1_health_check',
      chapter: 1, roles: ['merged', 'wife', 'husband'], tileKind: 'fate',
      badge: '⚡ 命運格・健康紅燈', icon: '🩺',
      title: '健檢報告出現紅字，醫師叮嚀要重視保養！',
      desc: '長期拼事業久坐熬夜，健檢報告亮起血脂與疲勞黃燈。要花錢跟時間好好調理嗎？',
      choices: [
        {
          title: '立刻安排進階健檢＋規律運動飲食調理！',
          hint: '花費 -10 萬・滿血復活 (幸福 +10 ❤️)',
          effect: { happy: 10, cashDelta: -10 },
          toast: '💚 身體才是最大的本金！調養半年後紅字全消！', toastType: 'good'
        },
        {
          title: '先不管它，等退休有空再來運動',
          hint: '省下 10 萬，但長期疲憊 (幸福 -11 💔)',
          effect: { happy: -11 },
          toast: '😮‍💨 整年精神都卡卡的，健康真的不能等退休才顧喔！', toastType: 'warn'
        }
      ]
    },
    {
      id: 'any_c1_lucky_draw',
      chapter: 1, roles: ['merged', 'wife', 'husband'], tileKind: 'chance',
      badge: '❓ 機會格・尾牙抽獎', icon: '🎰',
      title: '年終尾牙抽獎大戰！台上剩下大獎與現金紅包',
      desc: '主持人喊到你的名字上台二選一：可以直接抱走「安穩現金袋」，或挑戰轉盤抽「頭獎大禮包」！',
      choices: [
        {
          title: '穩穩拿走保證現金袋 (+10 萬) 存進水桶',
          hint: '100% 穩拿定存 +10 萬・幸福 +5',
          effect: { happy: 5, cashDelta: 10 },
          toast: '🧧 穩紮穩打最安心，紅包直接入庫！', toastType: 'good'
        },
        {
          title: '🎲 轉動幸運大輪盤拼頭獎！',
          hint: '🎲 60% 抱回 +32萬大獎 / 40% 只拿到安慰獎馬克杯',
          gamble: {
            chance: 0.60,
            win:  { happy: 14, cashDelta: 32, toast: '🎊 噹噹噹！！抽中特等獎 32 萬，全場尖叫歡呼！', toastType: 'good' },
            lose: { happy: 2,  cashDelta: 1,  toast: '☕ 獲得精美公司 Logo 馬克杯一個！至少明年喝咖啡不用買杯子哈哈！', toastType: 'info' }
          }
        }
      ]
    },
    {
      id: 'any_c1_friend_startup',
      chapter: 1, roles: ['merged', 'wife', 'husband'], tileKind: 'fate',
      badge: '⚡ 命運格・人情考驗', icon: '🤝',
      title: '多年老同學找你合夥開文青咖啡廳！',
      desc: '老同學滿懷熱血拿企劃書來：「只要出 30 萬當股東，明年展店五間直接翻倍！」你要出錢支持嗎？',
      choices: [
        {
          title: '婉拒合夥，只包個開業紅包並常去喝咖啡捧場',
          hint: '人情財產雙全 (支出 -2 萬・幸福 +4・紀律 +1)',
          effect: { discipline: 1, happy: 4, cashDelta: -2 },
          toast: '☕ 不碰不懂的副業、又能保住珍貴友誼，最高段！', toastType: 'good'
        },
        {
          title: '🎲 義氣相挺出資 25 萬當小股東賭一把！',
          hint: '🎲 40% 變成網紅名店大賺 +60萬 / 60% 隔年收攤血本無歸',
          gamble: {
            chance: 0.40,
            win:  { happy: 14, cashDelta: 60, toast: '🥐 竟然爆紅成排隊名店！分紅賺回 60 萬還有免費拿鐵喝！', toastType: 'good' },
            lose: { discipline: -1, happy: -8, cashDelta: -25, toast: '💸 餐飲業果然水很深…一年後黯然收攤，還是大盤 ETF 穩！', toastType: 'warn' }
          }
        }
      ]
    },

    // =========================================================================
    // ==================== 第二章 退休 30 年專屬事件池 (Ch.2) ====================
    // =========================================================================

    // ---- 特殊劇情錨點：黑天鵝 / 1997 / 牛市專屬 ----
    {
      id: 'ch2_blackswan_early',
      chapter: 2, roles: ['merged', 'wife', 'husband'], tileKind: 'event',
      scenarios: ['blackswan'],
      badge: '黑天鵝連擊考驗', icon: '🦢',
      title: '剛退休連兩年大崩盤！市場一片哀嚎',
      desc: '一退休就碰上超級黑天鵝連續重挫！財經名嘴天天喊退休族要破產了。你手中握著「台幣定存空頭水桶」＋「GK 動態護欄」，決定怎麼接招？',
      choices: [
        {
          title: '啟動空頭水桶護盾＋冷靜配合 GK 防禦微調！',
          hint: '一張便宜股票都不賣！改玩國內秘境 (幸福 -3)',
          effect: { happy: -3 },
          toast: '🛡️ 教科書級防禦！空頭水桶幫你完美擋住賣股殺傷力！', toastType: 'good'
        },
        {
          title: '不爽被減薪！照原本奢華預算花錢、砍股票來補',
          hint: '短期爽度 +3，但底部賤賣嚴重傷本 (-12% 股票)',
          effect: { assetFactor: 0.88, happy: 3 },
          toast: '⚠️ 剛退休就在最低點賣股是最大殺手，資產元氣大傷！', toastType: 'warn'
        }
      ]
    },
    {
      id: 'ch2_blackswan_valley',
      chapter: 2, roles: ['merged', 'wife', 'husband'], tileKind: 'event',
      scenarios: ['blackswan'],
      badge: '失落十年低谷', icon: '🌧️',
      title: '盤整低迷進入深水區，心態瀕臨極限！',
      desc: '旁邊採用「傳統固定 4%」的鄰居退休金已經快燒光了！看著帳面起起伏伏，你內心浮現「乾脆全部砍光存銀行」的念頭…',
      choices: [
        {
          title: '深呼吸穩住！享受散步、下廚與圖書館的慢活日常',
          hint: '守住全球股票復甦火種・心態大回血 (幸福 +12 ❤️)',
          effect: { happy: 12 },
          toast: '🌅 撐過最黑的夜就是黎明！留著股票才能吃到反彈！', toastType: 'good'
        },
        {
          title: '受夠了！全部股票出清轉定存再也不碰股市！',
          hint: '⚠️ 失去未來 20 年復甦複利！極易提早破產',
          effect: { panicAllCash: true, happy: -10 },
          toast: '😱 賣在黎明前最谷底！接下來市場大復甦全都與你無關了…', toastType: 'warn'
        }
      ]
    },
    {
      id: 'ch2_hist_crash',
      chapter: 2, roles: ['merged', 'wife', 'husband'], tileKind: 'event',
      scenarios: ['hist1997'],
      badge: '世紀股災考驗', icon: '🌊',
      title: '金融海嘯級暴跌來襲！帳面蒸發三分之一',
      desc: '全球銀行倒閉消息震驚市場，單年暴跌 -36%！這場歷史級大魔王就擋在眼前，怎麼應對？',
      choices: [
        {
          title: '死守 V8 水桶＋GK 紀律，絕不在谷底交出籌碼！',
          hint: '保留全部股數迎接暴力反彈・安心感 +5',
          effect: { happy: 5 },
          toast: '🏆 頂住了海嘯！保留滿手籌碼準備迎接後續大反彈！', toastType: 'good'
        },
        {
          title: '太害怕了，先砍賣 25% 股票壓壓驚…',
          hint: '嚴重錯過反彈 (-16% 股票)・幸福 -10',
          effect: { assetFactor: 0.84, happy: -10 },
          toast: '💔 賣在海嘯最低點，隔年大反彈只能看別人賺…', toastType: 'warn'
        },
        {
          title: '把今年生活費砍半改吃泡麵省錢！',
          hint: '省下 +55 萬現金，但生活品質崩壞 (幸福 -16 💔)',
          effect: { cashBonus: 55, happy: -16 },
          toast: '🍜 其實 GK 已經幫你算好安全防禦了，真的不用虐待自己啦！', toastType: 'warn'
        }
      ]
    },
    {
      id: 'ch2_bull_luxury',
      chapter: 2, roles: ['merged', 'wife', 'husband'], tileKind: 'dream',
      scenarios: ['bull'],
      badge: '大牛市繁榮加薪', icon: '🥂',
      title: '資產狂飆破紀錄！GK 強制幫你們加薪花錢！',
      desc: '大牛市讓提領率掉到 3.6% 以下，GK 亮起「繁榮加薪」綠燈！如果像傳統固定 4% 死守，老了會留下一億多花不完！',
      choices: [
        {
          title: '搭商務艙展開南北歐＋日本豪華鐵道圓夢之旅！',
          hint: '趁體力最好時把錢變成回憶・幸福度狂飆 +18 ❤️',
          effect: { happy: 18 },
          toast: '✈️ 太爽啦！資產還在繼續創高，這才是退休人生的正確打開方式！', toastType: 'good'
        },
        {
          title: '順手捐出一筆公益獎學金＋帶親友聚餐同樂',
          hint: '支出 -35 萬・內心富足 (幸福 +16 ❤️)',
          effect: { cashBonus: -35, happy: 16 },
          toast: '💖 分享財富的快樂遠超過看著數字發呆！', toastType: 'good'
        },
        {
          title: '捨不得花，繼續過超節儉生活把錢鎖進保險箱',
          hint: '資產更肥，但人生遺憾感上升 (幸福 -9)',
          effect: { happy: -9 },
          toast: '💰 小心變成「臨終時銀行存款最多的遺憾富翁」喔！', toastType: 'info'
        }
      ]
    },

    // ---- 💑 夫妻合體專屬 (Ch.2) ----
    {
      id: 'm_c2_cruise',
      chapter: 2, roles: ['merged'], tileKind: 'dream',
      badge: '夫妻退休圓夢', icon: '🚢',
      title: '地中海 21 天豪華郵輪 vs 深度慢旅 Long Stay！',
      desc: '退休後時間多到用不完！老婆想搭郵輪看夕陽、老公想在清邁／葡萄牙租公寓住一個月體驗當地生活！',
      choices: [
        {
          title: '全都要！先搭郵輪明年再 Long Stay（預算內妥善安排）',
          hint: '支出 -40 萬・夫妻甜蜜度爆表 (幸福 +17 ❤️)',
          effect: { cashBonus: -40, happy: 17 },
          toast: '🌅 在甲板上喝紅酒牽手看夕陽，這一切努力都值得了！', toastType: 'good'
        },
        {
          title: '精選高 CP 值清邁一個月慢旅，便宜又像渡假天堂！',
          hint: '在年度提領內搞定・幸福 +11 ❤️',
          effect: { happy: 11 },
          toast: '🥭 每天按摩吃芒果糯米飯，花不到台灣一半生活費超爽！', toastType: 'good'
        }
      ]
    },
    {
      id: 'm_c2_family_gift',
      chapter: 2, roles: ['merged'], tileKind: 'fate',
      badge: '家庭溫馨插曲', icon: '🏡',
      title: '親友喜事＋長輩居家無障礙整修需要幫忙！',
      desc: '突然有一筆溫馨的家庭大紅包與長輩安全扶手整修開銷（約 45 萬），要從哪裡支援？',
      choices: [
        {
          title: '大方從台幣定存水桶支應，一家平安最重要！',
          hint: '定存 -45 萬・內心踏實溫暖 (幸福 +11 ❤️)',
          effect: { cashBonus: -45, happy: 11 },
          toast: '❤️ 有底氣照顧身邊愛的人，就是存錢最棒的意義！', toastType: 'good'
        },
        {
          title: '量力而為贊助一半，另一半教大家申請政府補助',
          hint: '定存 -18 萬・聰明省荷包 (幸福 +7)',
          effect: { cashBonus: -18, happy: 7 },
          toast: '💡 原來長照與無障礙補助這麼好用，省下一大筆錢！', toastType: 'good'
        }
      ]
    },

    // ---- 👩 老婆獨立專屬 (Ch.2) ----
    {
      id: 'w_c2_cafe_dream',
      chapter: 2, roles: ['wife'], tileKind: 'dream',
      badge: '獨立女王圓夢', icon: '☕',
      title: '姐妹淘邀妳一起去日本旅居學花藝＋烘焙！',
      desc: '靠自己的台股 0050＋009826 退休就是這麼自由！閨蜜揪團去東京輕井澤住三週學花藝與法式甜點！',
      choices: [
        {
          title: '立刻報名！自己存的退休金就是要優雅享受！',
          hint: '支出 -28 萬・幸福感滿分 (+16 ❤️)',
          effect: { cashBonus: -28, happy: 16 },
          toast: '💐 在輕井澤森林裡插花喝下午茶，妳活成了最耀眼的自己！', toastType: 'good'
        },
        {
          title: '先在台灣報名精品手沖課，省下旅費加厚水桶',
          hint: '水桶安心 +15 萬・幸福 +8',
          effect: { cashBonus: 15, happy: 8 },
          toast: '☕ 每個週末邀請朋友來家裡喝咖啡，充實又愜意！', toastType: 'good'
        }
      ]
    },
    {
      id: 'w_c2_dividend_joy',
      chapter: 2, roles: ['wife'], tileKind: 'bonus',
      badge: '💎 0050 配息入帳', icon: '💰',
      title: '0050 除息大發紅包！自然現金息進帳啦',
      desc: '什麼事都沒做，戶頭自動叮咚匯入一大筆 0050 現金股息，加上 009826 免二代健保稅持續複利！',
      choices: [
        {
          title: '一半補滿空頭定存水桶，一半升級年度旅遊預算！',
          hint: '定存 +25 萬・幸福度 +10 ❤️',
          effect: { cashBonus: 25, happy: 10 },
          toast: '💎 股息幫妳扛生活費又幫妳存防空洞，太安心了！', toastType: 'good'
        },
        {
          title: '全部回補空頭水桶，把防禦值疊到最高！',
          hint: '定存 +45 萬・安全感 +6',
          effect: { cashBonus: 45, happy: 6 },
          toast: '🛡️ 水桶滿到溢出來，遇到大熊市也絲毫不慌！', toastType: 'good'
        }
      ]
    },

    // ---- 👨 老公獨立專屬 (Ch.2) ----
    {
      id: 'h_c2_camper_van',
      chapter: 2, roles: ['husband'], tileKind: 'dream',
      badge: '男人的退休浪漫', icon: '🚐',
      title: '改裝露營車環島＋紐西蘭自駕攝影計畫！',
      desc: '美股 VOO＋VT 幫你默默賺美金，現在每天都是星期天！你想規劃一趟夢幻露營自駕攝影旅行！',
      choices: [
        {
          title: '租高規露營車去紐西蘭南島拍銀河 2 週！',
          hint: '支出 -30 萬・熱血圓夢 (幸福 +16 ❤️)',
          effect: { cashBonus: -30, happy: 16 },
          toast: '🌌 在庫克山下拍出人生代表作！這就是財務自由的味道！', toastType: 'good'
        },
        {
          title: '先開現有愛車環台灣百岳秘境，省錢又硬派！',
          hint: '零額外支出・幸福 +10 ❤️',
          effect: { happy: 10 },
          toast: '⛰️ 台灣山海風景美得像畫，退休生活充實滿點！', toastType: 'good'
        }
      ]
    },
    {
      id: 'h_c2_usd_windfall',
      chapter: 2, roles: ['husband'], tileKind: 'chance',
      badge: '❓ 美金匯兌紅利', icon: '🦅',
      title: '美元強勢升值！提領美股匯回台幣多賺匯差',
      desc: '剛好到了年度提領補水桶的時間點，美元匯率意外大漲，把美金換回台幣瞬間多出一筆匯兌紅利！',
      choices: [
        {
          title: '順勢多換一年的生活費存進台幣定存水桶！',
          hint: '台幣水桶 +40 萬・防禦大幅增強 (幸福 +7)',
          effect: { cashBonus: 40, happy: 7 },
          toast: '🛡️ 匯率紅利直接鎖進台幣防空洞，美股退休太順手啦！', toastType: 'good'
        },
        {
          title: '留著原計畫不動，多賺的匯差拿去升級高爾夫／音響裝備',
          hint: '幸福度 +12 ❤️・生活質感大升級',
          effect: { happy: 12 },
          toast: '🎵 客廳響起發燒級交響樂，退休品味直接拉滿！', toastType: 'good'
        }
      ]
    },

    // ---- 🌍 第二章共通大富翁隨機事件 (醫療 / 通膨 / 幸運 / 黃金後半場) ----
    {
      id: 'any_c2_medical',
      chapter: 2, roles: ['merged', 'wife', 'husband'], tileKind: 'fate',
      badge: '⚡ 命運格・自費醫療', icon: '🏥',
      title: '突發高品質自費牙科／微創手術支出！',
      desc: '年紀漸長難免要進廠保養，醫師建議採用復原快、無痛的高階自費療程（約 45 萬）。',
      choices: [
        {
          title: '毫無懸念選最好的醫療！錢就是用來保護身體的',
          hint: '支出 -45 萬・迅速康復 (幸福 +10 ❤️)',
          effect: { cashBonus: -45, happy: 10 },
          toast: '✨ 兩週後生龍活虎！還好提早準備了厚實的退休現金牆！', toastType: 'good'
        },
        {
          title: '忍痛選最陽春健保方案省錢',
          hint: '支出 -8 萬，但恢復慢又難受 (幸福 -12 💔)',
          effect: { cashBonus: -8, happy: -12 },
          toast: '😣 省了錢卻受了好多苦，記得退休金本來就是拿來照顧自己的！', toastType: 'warn'
        }
      ]
    },
    {
      id: 'any_c2_inflation_spike',
      chapter: 2, roles: ['merged', 'wife', 'husband'], tileKind: 'fate',
      badge: '⚡ 命運格・物價有感', icon: '🛒',
      title: '今年生鮮蔬果與外食價格齊漲 15%！',
      desc: '逛一趟超市發現購物車變貴好多！這就是為什麼退休後不能只存定存，必須保留 85%+ 全球股票抗通膨！',
      choices: [
        {
          title: '靠 GK 通膨連動調整預算，順便精進居家料理樂趣！',
          hint: '股票複利幫你扛通膨・支出 -10 萬・幸福 +5',
          effect: { cashBonus: -10, happy: 5 },
          toast: '🥗 在家做出米其林水準早午餐，健康又完全不怕物價漲！', toastType: 'good'
        },
        {
          title: '完全不改消費習慣，照樣餐餐高檔餐廳！',
          hint: '支出 -28 萬・美食療癒 (幸福 +9 ❤️)',
          effect: { cashBonus: -28, happy: 9 },
          toast: '🍣 吃得超開心！幸好全球股票長期跑贏通膨！', toastType: 'info'
        }
      ]
    },
    {
      id: 'any_c2_golden_unlock',
      chapter: 2, roles: ['merged', 'wife', 'husband'], tileKind: 'bonus',
      badge: '💎 GK 黃金後半場', icon: '🔓',
      title: '進入退休最後 15 年：「減薪護欄正式關閉！」',
      desc: '依照 GK 規則，最後 15 年不再強制觸發 -10% 保本減薪！你們可以更從容、安心地享受人生下半場！',
      choices: [
        {
          title: '慶祝解鎖！安排一趟夢想中的極光或郵輪之旅',
          hint: '幸福度 +14 ❤️・自在享受黃金歲月',
          effect: { happy: 14 },
          toast: '🌌 看著夜空漫舞的極光，感謝當年那個乖乖執行的自己！', toastType: 'good'
        },
        {
          title: '趁行情好，撥一點獲利把長照醫療預備金補滿',
          hint: '定存水桶 +45 萬・無後顧之憂 (幸福 +8)',
          effect: { cashBonus: 45, happy: 8 },
          toast: '🛡️ 醫療與長照防護網滿格，心情前所未有的輕盈！', toastType: 'good'
        }
      ]
    },
    {
      id: 'any_c2_hobby_luck',
      chapter: 2, roles: ['merged', 'wife', 'husband'], tileKind: 'chance',
      badge: '❓ 機會格・退休第二春', icon: '🎨',
      title: '退休後的興趣（攝影／手作／分享理財）意外爆紅！',
      desc: '閒來無事經營的興趣小社群突然被出版社與品牌相中，邀請合作出書或開講座！',
      choices: [
        {
          title: '佛系接案當好玩，順手賺一筆旅遊零用金！',
          hint: '100% 穩賺 +24 萬定存・成就感爆表 (幸福 +11 ❤️)',
          effect: { cashBonus: 24, happy: 11 },
          toast: '📖 退休後不為錢工作，做喜歡的事竟然還順便賺錢，太讚了！', toastType: 'good'
        },
        {
          title: '🎲 認真投入打造精品聯名企劃！',
          hint: '🎲 65% 大熱賣進帳 +65萬＋幸福+14 / 35% 太累反扣幸福 -5',
          gamble: {
            chance: 0.65,
            win:  { cashBonus: 65, happy: 14, toast: '🌟 大爆賣！直接變身銀髮網紅，旅費暴增 65 萬！', toastType: 'good' },
            lose: { cashBonus: 10, happy: -5, toast: '😮‍💨 趕交稿累到像回到上班族，還是輕鬆享受退休就好哈哈！', toastType: 'info' }
          }
        }
      ]
    },
    {
      id: 'any_c2_scam_alert',
      chapter: 2, roles: ['merged', 'wife', 'husband'], tileKind: 'fate',
      badge: '⚡ 命運格・防詐警報', icon: '🚨',
      title: '假理財群組私訊：「穩賺不賠未上市飆股內線！」',
      desc: '退休族最常遇到的頭號風險其實不是股市下跌，而是詐騙！對方把獲利對帳單 P 得超逼真…',
      choices: [
        {
          title: '秒封鎖＋打 165 反詐騙！我只信 V8 全球大盤 ETF',
          hint: '零損失！獲得「防詐達人」安心加成 (幸福 +8)',
          effect: { happy: 8 },
          toast: '👮 帥爆！守住一輩子心血，順便提醒親友別上當！', toastType: 'good'
        },
        {
          title: '半信半疑匯一點小錢試水溫…',
          hint: '⚠️ 立刻被封鎖！白白損失 -40 萬・氣到血壓升 (幸福 -12)',
          effect: { cashBonus: -40, happy: -12 },
          toast: '💢 果然是詐騙！好險只試了一點點，天下真的沒有白吃的午餐！', toastType: 'warn'
        }
      ]
    },
    {
      id: 'any_c2_rebalance_bonus',
      chapter: 2, roles: ['merged', 'wife', 'husband'], tileKind: 'bonus',
      badge: '💎 複利格・聰明再平衡', icon: '⚖️',
      title: '年度總體檢：股票漲太多，要幫定存水桶補水嗎？',
      desc: '趁著市場氣氛熱絡，剛好可以「賣高補水」把空頭現金水桶重新灌滿，或是讓股票繼續奔跑！',
      choices: [
        {
          title: '落袋為安！獲利了結一小口把空頭水桶灌滿 (+50萬)',
          hint: '定存 +50 萬・股票微調 -3%・超安心 (幸福 +6)',
          effect: { cashBonus: 50, assetFactor: 0.97, happy: 6 },
          toast: '💧 水桶裝滿滿！下次大熊市來也能繼續零壓力喝水桶！', toastType: 'good'
        },
        {
          title: '🎲 賭牛市還會續漲，水桶不補直接衝！',
          hint: '🎲 60% 資產再拉高 +5% / 40% 遇到回檔微損 -3%',
          gamble: {
            chance: 0.60,
            win:  { assetFactor: 1.05, happy: 8,  toast: '🚀 押對了！搭上狂牛順風車資產再創高峰！', toastType: 'good' },
            lose: { assetFactor: 0.97, happy: -4, toast: '🌧️ 稍微回檔了一點，下次逢高還是乖乖補點水桶吧！', toastType: 'warn' }
          }
        }
      ]
    },
    // ---- 更多豐富隨機事件 (讓重玩 5 次以上依然處處驚喜！) ----
    {
      id: 'm_c1_car_choice',
      chapter: 1, roles: ['merged'], tileKind: 'dream',
      badge: '夫妻換車大辯論', icon: '🚗',
      title: '老車邁入第 12 年！要換豪華進口休旅車嗎？',
      desc: '展間業務超熱情，頂級休旅車開起來超安靜！但車價 180 萬會吃掉不少投資子彈，夫妻倆決定？',
      choices: [
        {
          title: '買省油高妥善率國產／油電車，差額全留給 V8 複利！',
          hint: '支出 -18 萬・紀律 +1・實用安心 (幸福 +6)',
          effect: { discipline: 1, happy: 6, cashDelta: -18 },
          toast: '🚙 省下來的錢 15 年後變成一台保時捷的價值，超聰明！', toastType: 'good'
        },
        {
          title: '人生苦短，直接升級夢想豪華休旅車！',
          hint: '支出 -42 萬・安全舒適感爆表 (幸福 +15 ❤️)',
          effect: { happy: 15, cashDelta: -42 },
          toast: '🚘 坐進皮椅放著音樂出遊，夫妻幸福指數飆升！', toastType: 'good'
        },
        {
          title: '都市交通超方便！老車報廢改搭計程車＋租車出遊',
          hint: '省下停車保養費 (定存 +20 萬)・但偶爾叫車微不便 (幸福 -2)',
          effect: { discipline: 1, happy: -2, cashDelta: 20 },
          toast: '🚕 免養車、免繳牌照燃料稅，現金流瞬間大釋放！', toastType: 'info'
        }
      ]
    },
    {
      id: 'm_c1_parents_trip',
      chapter: 1, roles: ['merged'], tileKind: 'dream',
      badge: '孝親溫馨時刻', icon: '👨‍👩‍👧‍👦',
      title: '安排雙方爸媽一起去宜蘭／花蓮包棟家族旅行！',
      desc: '趁爸媽還走得動，提議包一棟有電梯的溫泉民宿三代同堂熱鬧三天！',
      choices: [
        {
          title: '立刻訂房！留下最珍貴的家族合照',
          hint: '支出 -12 萬・溫暖滿分 (幸福 +14 ❤️)',
          effect: { happy: 14, cashDelta: -12 },
          toast: '📷 爸媽笑得合不攏嘴，這筆錢花得比什麼都值得！', toastType: 'good'
        },
        {
          title: '改辦高檔飯店一日聚餐，兼顧預算與團圓',
          hint: '支出 -4 萬・幸福 +7',
          effect: { happy: 7, cashDelta: -4 },
          toast: '🍽️ 吃得開心又不會太累，長輩也很滿意！', toastType: 'good'
        }
      ]
    },
    {
      id: 'w_c1_fill_dividend',
      chapter: 1, roles: ['wife'], tileKind: 'bonus',
      badge: '💎 0050 秒填息慶祝', icon: '🎊',
      title: '0050 除息當天竟然「一日秒填息」！',
      desc: '台股氣勢如虹，妳手上的 0050 不但領到股息還馬上漲回原價，等於憑空多賺一包大紅包！',
      choices: [
        {
          title: '把這筆股息立刻再投入 0050 買更多零股！',
          hint: '股票 +14 萬・複利滾雪球・幸福 +6',
          effect: { discipline: 1, happy: 6, equityDelta: 14 },
          toast: '❄️ 股息生零股、零股再生股息，這就是台股複利的魔法！', toastType: 'good'
        },
        {
          title: '約姐妹吃頂級下午茶慶祝秒填息！',
          hint: '幸福度 +12 ❤️・小小慶祝無負擔',
          effect: { happy: 12 },
          toast: '🍰 邊吃千層蛋糕邊聊理財，姐妹們全都佩服妳！', toastType: 'good'
        }
      ]
    },
    {
      id: 'w_c1_career_leap',
      chapter: 1, roles: ['wife'], tileKind: 'chance',
      badge: '❓ 職場大躍進', icon: '💼',
      title: '獵人頭挖角！高薪主管職 vs 準時下班神仙缺',
      desc: '收到一份年薪多 30 萬的管理職 Offer，但每週可能要多加班幾天。妳目前已經有很穩的投資計畫，怎麼選？',
      choices: [
        {
          title: '接下挑戰衝刺兩年！把加薪全灌進 009826！',
          hint: '股票 +32 萬・工作稍累 (幸福 -5)',
          effect: { discipline: 1, happy: -5, equityDelta: 32 },
          toast: '🚀 薪水跟資產雙雙起飛，提早退休又近了一大步！', toastType: 'good'
        },
        {
          title: '留在舒服的現職！準時下班去運動＋陪家人',
          hint: '生活品質大勝 (幸福 +12 ❤️)・維持原節奏',
          effect: { happy: 12 },
          toast: '🌷 擁有自己的下班時間才是最棒的奢侈品！', toastType: 'good'
        }
      ]
    },
    {
      id: 'h_c1_wire_fee',
      chapter: 1, roles: ['husband'], tileKind: 'bonus',
      badge: '💎 美股電匯省錢技', icon: '🏦',
      title: '搶到銀行全額到匯限時零手續費優惠！',
      desc: '平常電匯美金到海外券商要花一筆手續費，今年搶到銀行 VIP 限時免郵電費＋匯率減碼優惠！',
      choices: [
        {
          title: '一次把整年度美股額度優雅匯過去買好買滿！',
          hint: '省費紅利 (股票 +12 萬)・紀律 +1・幸福 +6',
          effect: { discipline: 1, happy: 6, equityDelta: 12 },
          toast: '🦅 省下的手續費通通變成 VOO/VT 股數，超爽！', toastType: 'good'
        },
        {
          title: '順便把美金零錢留在定存牆賺高息',
          hint: '定存牆 +14 萬・安心 +5',
          effect: { happy: 5, cashDelta: 14 },
          toast: '💵 細節省錢也是長期致富的秘密！', toastType: 'good'
        }
      ]
    },
    {
      id: 'h_c1_crypto_fomo',
      chapter: 1, roles: ['husband'], tileKind: 'fate',
      badge: '⚡ 幣圈暴漲誘惑', icon: '🪙',
      title: '同事靠虛擬貨幣翻倍炫耀買新車！',
      desc: '工程師群組瘋狂貼對帳單：「你還在買 VOO/VT 年化 7%？幣圈一個月就翻倍了啦！」心臟癢癢的你決定？',
      choices: [
        {
          title: '淡定祝福他！我只守住睡得著的 V8 全球分散核心',
          hint: '紀律 +1・免受暴跌驚嚇 (幸福 +7)・複利穩健 +1.5%',
          effect: { discipline: 1, happy: 7, equityBonus: 1.015 },
          toast: '🧘 半年後幣圈腰斬，你的 VOO/VT 繼續穩穩向上！', toastType: 'good'
        },
        {
          title: '🎲 用 15 萬小額娛樂倉去幣圈衝浪試手氣！',
          hint: '🎲 40% 幸運翻倍賺 +35萬 / 60% 瞬間腰斬少 -15萬',
          gamble: {
            chance: 0.40,
            win:  { happy: 11, cashDelta: 35, toast: '🚀 哇賽抓到一波暴衝立刻提現回台幣定存，見好就收！', toastType: 'good' },
            lose: { discipline: -1, happy: -7, cashDelta: -15, toast: '🎢 體驗了一次雲霄飛車腰斬，乖乖回到指數懷抱！', toastType: 'warn' }
          }
        }
      ]
    },
    {
      id: 'm_c2_grand_tour',
      chapter: 2, roles: ['merged'], tileKind: 'chance',
      badge: '❓ 里程點數神兌換', icon: '🎫',
      title: '累積的信用卡里程竟然換到雙人免費商務艙！',
      desc: '整理帳戶發現這些年累積的點數剛好夠換「台北－維也納」雙人來回商務艙機票！',
      choices: [
        {
          title: '說走就走！只花住宿吃喝錢爽玩奧捷兩週！',
          hint: '省下巨額機票・幸福度 +16 ❤️',
          effect: { happy: 16 },
          toast: '🎻 在維也納金色大廳聽音樂會，免費商務艙躺平飛超享受！', toastType: 'good'
        },
        {
          title: '順便把旅費多餘預算回存台幣定存水桶',
          hint: '定存水桶 +20 萬・幸福 +8',
          effect: { cashBonus: 20, happy: 8 },
          toast: '✈️ 又玩到歐洲又順手存了錢，雙贏！', toastType: 'good'
        }
      ]
    },
    {
      id: 'w_c2_health_spa',
      chapter: 2, roles: ['wife'], tileKind: 'chance',
      badge: '❓ 樂齡養生秘境', icon: '♨️',
      title: '發現超療癒的溫泉養生會館長住專案！',
      desc: '退休後不必人擠人，平日入住頂級溫泉飯店竟然只要假日三折價，還附每日瑜珈課！',
      choices: [
        {
          title: '直接訂一週平日放空行程，享受退休族專屬特權！',
          hint: '預算內輕鬆負擔・幸福度 +14 ❤️',
          effect: { happy: 14 },
          toast: '♨️ 週二早上獨享整座露天溫泉池，退休真的太棒了！', toastType: 'good'
        },
        {
          title: '揪三位好姐妹分攤包棟 Villa，省錢又歡樂！',
          hint: '省下預算 (定存 +12 萬)・幸福度 +12 ❤️',
          effect: { cashBonus: 12, happy: 12 },
          toast: '🥂 聊到半夜像回到大學宿舍一樣開心！', toastType: 'good'
        }
      ]
    },
    {
      id: 'h_c2_watch_dream',
      chapter: 2, roles: ['husband'], tileKind: 'dream',
      badge: '退休紀念禮', icon: '⌚',
      title: '專櫃通知：排隊多年的經典機械錶到貨了！',
      desc: '工作三十年總算自由了！專櫃打來問你要不要買一支經典紀念錶犒賞這輩子的努力？',
      choices: [
        {
          title: '買下去！紀念這輩子靠紀律換來的自由人生',
          hint: '支出 -28 萬・成就感破表 (幸福 +15 ❤️)',
          effect: { cashBonus: -28, happy: 15 },
          toast: '⌚ 戴上手腕那一刻，滿滿都是對自己努力的驕傲！', toastType: 'good'
        },
        {
          title: '買支輕量智慧運動錶監測健康，省下的錢留著環遊世界！',
          hint: '支出 -3 萬・健康＋荷包兼顧 (幸福 +9)',
          effect: { cashBonus: -3, happy: 9 },
          toast: '🏃‍♂️ 每天達標一萬步，健康長壽就是最貴的奢侈品！', toastType: 'good'
        }
      ]
    },
    {
      id: 'any_c2_mystery_box',
      chapter: 2, roles: ['merged', 'wife', 'husband'], tileKind: 'chance',
      badge: '❓ 大富翁神秘禮盒', icon: '🎁',
      title: '路邊踩到閃閃發光的「退休驚喜盲盒」！',
      desc: '地圖上出現一個發光的神秘金色禮盒！你要直接換成安穩的定存利息，還是親手拆開賭個大獎？',
      choices: [
        {
          title: '穩穩換成定存現金紅包 (+22 萬)',
          hint: '100% 進帳定存 +22 萬・幸福 +5',
          effect: { cashBonus: 22, happy: 5 },
          toast: '💰 穩穩入袋最安心！', toastType: 'good'
        },
        {
          title: '🎲 打開神秘金盒碰手氣！',
          hint: '🎲 65% 爆出超級大禮 (+65萬＋幸福+12) / 35% 只是搞笑紀念品',
          gamble: {
            chance: 0.65,
            win:  { cashBonus: 65, happy: 12, toast: '🎉 金光閃閃！！開出超級退休大禮包 +65 萬！', toastType: 'good' },
            lose: { cashBonus: 0,  happy: 4,  toast: '🎈 跳出一張寫著「平安健康就是最大財富」的可愛卡片，也算暖心啦哈哈！', toastType: 'info' }
          }
        }
      ]
    },
    {
      id: 'any_c2_random_universe',
      chapter: 2, roles: ['merged', 'wife', 'husband'], tileKind: 'event',
      scenarios: ['random'],
      badge: '🎲 平行宇宙時空分岔', icon: '🌌',
      title: '未知平行宇宙出現劇烈轉折！你相信自己的配置嗎？',
      desc: '這個平行宇宙完全不按牌理出牌！沒人知道明年是大暴漲還是突然殺盤，現在你可以微調一次戰術：',
      choices: [
        {
          title: '堅守 V8 原配置（股債水桶不亂動），以不變應萬變！',
          hint: '保持最佳複利＋水桶結構・安心感 +9 ❤️',
          effect: { happy: 9 },
          toast: '🌌 面對未知的最好武器，就是全球分散＋現金水桶！', toastType: 'good'
        },
        {
          title: '🎲 預判明年大漲，把 30% 水桶拿去抄底股票！',
          hint: '🎲 55% 神預判大賺 +6% 資產 / 45% 判斷失誤 -4% 資產',
          gamble: {
            chance: 0.55,
            win:  { assetFactor: 1.06, happy: 10, toast: '🔮 神預言！抄底剛好遇上大反彈，資產暴衝！', toastType: 'good' },
            lose: { assetFactor: 0.96, happy: -6, toast: '🌀 平行宇宙果然難猜！幸好沒押太多！', toastType: 'warn' }
          }
        },
        {
          title: '保守強化水桶：轉撥一點股票把現金牆加厚 +40萬',
          hint: '定存 +40 萬・股票微減 -2%・安全感 +6',
          effect: { cashBonus: 40, assetFactor: 0.98, happy: 6 },
          toast: '🛡️ 多一層現金盾牌，面對未知宇宙更從容！', toastType: 'info'
        }
      ]
    }
  ];

  // ---- 洗牌工具 ----
  function shuffle(arr) {
    const copy = arr.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  // ---- 隨機挑選本局時代詞綴 ----
  function pickRandomModifier() {
    return WORLD_MODIFIERS[Math.floor(Math.random() * WORLD_MODIFIERS.length)];
  }

  // ---- 為單局動態抽取不重複事件（結合角色專屬 + 難度 + 隨機格）----
  function buildRunEventMap(chapter, perspective, scenarioId, tileKinds) {
    const usedIds = new Set();
    const map = {};

    // 依角色與章節過濾可用事件
    const roleSpecific = POOL.filter(ev =>
      ev.chapter === chapter &&
      ev.roles.includes(perspective) &&
      ev.roles.length === 1 &&
      (!ev.scenarios || ev.scenarios.includes(scenarioId))
    );
    const scenarioSpecific = POOL.filter(ev =>
      ev.chapter === chapter &&
      ev.roles.includes(perspective) &&
      ev.scenarios && ev.scenarios.includes(scenarioId)
    );
    const shared = POOL.filter(ev =>
      ev.chapter === chapter &&
      ev.roles.includes(perspective) &&
      ev.roles.length > 1 &&
      (!ev.scenarios || ev.scenarios.includes(scenarioId))
    );

    const roleQueue = shuffle(roleSpecific);
    const scenQueue = shuffle(scenarioSpecific);
    const sharedQueue = shuffle(shared);

    function pickMatching(kind) {
      // 1. 優先抽情境專屬 (如黑天鵝 / 1997 / 牛市)
      let idx = scenQueue.findIndex(e => !usedIds.has(e.id));
      if (idx >= 0 && (kind === 'event' || Math.random() < 0.65)) {
        const ev = scenQueue.splice(idx, 1)[0];
        usedIds.add(ev.id);
        return ev;
      }
      // 2. 其次優先抽角色專屬 (讓老婆 / 老公 / 夫妻體感明顯不同！)
      idx = roleQueue.findIndex(e => !usedIds.has(e.id) && e.tileKind === kind);
      if (idx < 0) idx = roleQueue.findIndex(e => !usedIds.has(e.id));
      if (idx >= 0 && Math.random() < 0.72) {
        const ev = roleQueue.splice(idx, 1)[0];
        usedIds.add(ev.id);
        return ev;
      }
      // 3. 最後抽符合格子類型的共通事件
      idx = sharedQueue.findIndex(e => !usedIds.has(e.id) && e.tileKind === kind);
      if (idx < 0) idx = sharedQueue.findIndex(e => !usedIds.has(e.id));
      if (idx >= 0) {
        const ev = sharedQueue.splice(idx, 1)[0];
        usedIds.add(ev.id);
        return ev;
      }
      // 4. 若還有剩餘角色專屬也補上
      if (roleQueue.length > 0) {
        const ev = roleQueue.shift();
        usedIds.add(ev.id);
        return ev;
      }
      return null;
    }

    // 針對每一個特殊格指派隨機事件
    Object.keys(tileKinds).forEach(stepKey => {
      const kind = tileKinds[stepKey];
      const ev = pickMatching(kind);
      if (ev) {
        map[stepKey] = ev;
      }
    });

    return map;
  }

  // ---- 實例化一張卡片：隨機打亂選項順序 + 依難度與詞綴動態浮動數值 ----
  function materializeEvent(rawEv, ctxOpts) {
    const expMult = (ctxOpts.expenseScale || 1.0) * (ctxOpts.modifier?.expenseMult || 1.0);
    const stressMult = (ctxOpts.happyStress || 1.0) * (ctxOpts.modifier?.happyDrainMult || 1.0);
    const rewardMult = ctxOpts.modifier?.rewardBoost || 1.0;
    const perspScale = ctxOpts.perspective === 'merged' ? 1.0 : 0.65;
    // 每次開局加一點 ±15% 隨機微浮動，讓數值不再死背！
    const jitter = () => 0.88 + Math.random() * 0.24;

    function scaleEffect(eff) {
      if (!eff) return {};
      const out = Object.assign({}, eff);
      if (typeof out.happy === 'number') {
        if (out.happy < 0) {
          out.happy = Math.round(out.happy * stressMult * jitter());
          if (out.happy === 0) out.happy = -1;
        } else {
          out.happy = Math.max(1, Math.round(out.happy * jitter()));
        }
      }
      if (typeof out.cashDelta === 'number') {
        const m = out.cashDelta < 0 ? expMult : rewardMult;
        out.cashDelta = Math.round(out.cashDelta * perspScale * m * jitter());
      }
      if (typeof out.cashBonus === 'number') {
        const m = out.cashBonus < 0 ? expMult : rewardMult;
        out.cashBonus = Math.round(out.cashBonus * perspScale * m * jitter());
      }
      if (typeof out.equityDelta === 'number') {
        const m = out.equityDelta < 0 ? expMult : rewardMult;
        out.equityDelta = Math.round(out.equityDelta * perspScale * m * jitter());
      }
      return out;
    }

    function buildHint(ch, scaledEff, scaledGamble) {
      if (scaledGamble) {
        const pct = Math.round(scaledGamble.chance * 100);
        return `🎲 機率開獎 (${pct}% 大成功 / ${100 - pct}% 翻車) ・點下去現場擲骰！`;
      }
      const parts = [];
      const cashVal = scaledEff.cashDelta ?? scaledEff.cashBonus;
      if (cashVal) parts.push(`現金牆 ${cashVal > 0 ? '+' : ''}${cashVal}萬`);
      if (scaledEff.equityDelta) parts.push(`股票 ${scaledEff.equityDelta > 0 ? '+' : ''}${scaledEff.equityDelta}萬`);
      if (scaledEff.equityBonus && scaledEff.equityBonus !== 1) {
        const pct = ((scaledEff.equityBonus - 1) * 100).toFixed(1);
        parts.push(`複利 ${Number(pct) > 0 ? '+' : ''}${pct}%`);
      }
      if (scaledEff.assetFactor && scaledEff.assetFactor !== 1) {
        const pct = ((scaledEff.assetFactor - 1) * 100).toFixed(0);
        parts.push(`資產 ${Number(pct) > 0 ? '+' : ''}${pct}%`);
      }
      if (scaledEff.panicSell) parts.push(`⚠️ 恐慌賣股`);
      if (scaledEff.panicAllCash) parts.push(`⚠️ 全部清倉轉定存`);
      if (scaledEff.discipline > 0) parts.push(`紀律 +${scaledEff.discipline}`);
      if (scaledEff.happy) parts.push(`幸福 ${scaledEff.happy > 0 ? '+' : ''}${scaledEff.happy} ❤️`);
      return parts.length > 0 ? parts.join('・') : ch.hint;
    }

    const choices = shuffle(rawEv.choices).map(ch => {
      if (ch.gamble) {
        const scaledGamble = {
          chance: ch.gamble.chance,
          win: scaleEffect(ch.gamble.win),
          lose: scaleEffect(ch.gamble.lose)
        };
        return {
          title: ch.title,
          hint: buildHint(ch, null, scaledGamble),
          gamble: scaledGamble,
          isGamble: true
        };
      }
      const scaledEff = scaleEffect(ch.effect);
      return {
        title: ch.title,
        hint: buildHint(ch, scaledEff, null),
        effect: scaledEff,
        toast: ch.toast,
        toastType: ch.toastType || 'info',
        isGamble: false
      };
    });

    return {
      id: rawEv.id,
      badge: rawEv.badge,
      icon: rawEv.icon,
      title: rawEv.title,
      desc: rawEv.desc,
      choices
    };
  }

  return {
    WORLD_MODIFIERS,
    POOL,
    TOTAL_EVENT_COUNT: POOL.length,
    pickRandomModifier,
    buildRunEventMap,
    materializeEvent
  };
})();
