// ============================================================
// AssetPoly — V8 夫妻全球分散計畫 & 退休 30 年壓力測試真實數據
// ============================================================
window.ASSET_DATA = (function () {
  // 2026 起始資產 (單位: 萬元台幣)
  const INITIAL_ASSETS = {
    etf0050: 384.4,   // 老婆: 元大0050 + 富邦006208 合併
    etf009826: 0.0,   // 老婆: 貝萊德累積型全球ETF
    cashW: 0.0,       // 老婆: 台幣定存牆
    etfVOO: 188.3,    // 老公: Schwab VOO
    etfVT: 0.0,       // 老公: 全球股票 VT
    cashH: 2.0        // 老公: 美元現金 + 未來台幣定存
  };

  // 各資產長期預期年報酬率 & 現金殖利率 (V8 表)
  const ASSET_RATES = {
    etf0050:   { ret: 0.070, div: 0.0320, name: '0050',   owner: 'wife',    cls: 'etf-tw' },
    etf009826: { ret: 0.061, div: 0.0000, name: '009826', owner: 'wife',    cls: 'etf-global-tw' },
    cashW:     { ret: 0.015, div: 0.0150, name: '定存牆', owner: 'wife',    cls: 'cash' },
    etfVOO:    { ret: 0.070, div: 0.0091, name: 'VOO',    owner: 'husband', cls: 'etf-us' },
    etfVT:     { ret: 0.065, div: 0.0126, name: 'VT',     owner: 'husband', cls: 'etf-vt' },
    cashH:     { ret: 0.015, div: 0.0150, name: '定存牆', owner: 'husband', cls: 'cash' }
  };

  // 2026–2043 18年 V8 節奏表 (每年投入萬元 + 階段標籤 + 格子圖示)
  const CH1_SCHEDULE = [
    { year: 2026, ageH: 38, ageW: 40, tag: '佈局啟航', icon: '🏡', wAsset: 'etf0050',   wAdd: 0,  hAsset: 'etfVOO', hAdd: 0,  story: '2026 啟航！整理好夫妻資產，手牽手踏上 18 年築夢地圖。', special: 'start' },
    { year: 2027, ageH: 39, ageW: 41, tag: '穩健養氣', icon: '🌱', wAsset: 'etf0050',   wAdd: 50, hAsset: 'cashH',  hAdd: 50, story: '老婆定期投入 0050 (+50萬)，老公先存 50 萬台幣定存養氣打底！', special: 'event' },
    { year: 2028, ageH: 40, ageW: 42, tag: '外財續旺', icon: '📈', wAsset: 'etf0050',   wAdd: 50, hAsset: 'etfVOO', hAdd: 60, story: '雙引擎全開！老婆穩買 0050、老公進攻美股 VOO (+60萬)。' },
    { year: 2029, ageH: 41, ageW: 43, tag: '外財極年', icon: '⛈️', wAsset: 'etf0050',   wAdd: 50, hAsset: 'etfVOO', hAdd: 60, story: '市場突然震盪拉回！正是考驗夫妻投資紀律的關鍵一年。', special: 'event' },
    { year: 2030, ageH: 42, ageW: 44, tag: '加速衝刺', icon: '🚀', wAsset: 'etf0050',   wAdd: 60, hAsset: 'etfVOO', hAdd: 60, story: '薪資成長加碼！兩人各投入 60 萬，複利雪球開始明顯變大。' },
    { year: 2031, ageH: 43, ageW: 45, tag: '主財封頂', icon: '👑', wAsset: 'etf0050',   wAdd: 60, hAsset: 'etfVOO', hAdd: 60, story: '大里程碑！老婆 0050 與老公 VOO 投入全部封頂達標！', special: 'event', medal: '👑 主財封頂達人' },
    { year: 2032, ageH: 44, ageW: 46, tag: '全球啟航', icon: '🌍', wAsset: 'etf009826', wAdd: 60, hAsset: 'etfVT',  hAdd: 60, story: '進軍全世界！老婆轉買 009826 累積型全球 ETF，老公啟動 VT 佈局！', special: 'event', medal: '🌍 全球分散領航員' },
    { year: 2033, ageH: 45, ageW: 47, tag: '免稅複利', icon: '✨', wAsset: 'etf009826', wAdd: 50, hAsset: 'etfVT',  hAdd: 60, story: '009826 不配息自動滾存，省下股息稅與 2.11% 二代健保補充保費！' },
    { year: 2034, ageH: 46, ageW: 48, tag: '雪球滾動', icon: '❄️', wAsset: 'etf009826', wAdd: 50, hAsset: 'etfVT',  hAdd: 50, story: '資產突破 2,000 萬大關感！每年光靠複利就幫你們賺進一筆年薪。' },
    { year: 2035, ageH: 47, ageW: 49, tag: '十年考驗', icon: '🎁', wAsset: 'etf009826', wAdd: 50, hAsset: 'etfVT',  hAdd: 50, story: '計畫進入第 10 年！生活出現誘人消費與旅遊提案，怎麼平衡？', special: 'event' },
    { year: 2036, ageH: 48, ageW: 50, tag: '半百從容', icon: '🌿', wAsset: 'etf009826', wAdd: 50, hAsset: 'etfVT',  hAdd: 40, story: '老公進入 50 歲前夕，逐步放緩 VT 投入節奏，穩穩累積。' },
    { year: 2037, ageH: 49, ageW: 51, tag: 'VT 封倉',  icon: '📦', wAsset: 'etf009826', wAdd: 50, hAsset: 'etfVT',  hAdd: 40, story: '老公 VT 累積 300 萬正式封倉！美股配置大功告成。', medal: '📦 美股 VT 封倉' },
    { year: 2038, ageH: 50, ageW: 52, tag: '築牆養氣①', icon: '🧱', wAsset: 'etf009826', wAdd: 50, hAsset: 'cashH',  hAdd: 50, story: '老公啟動「台幣定存築牆」！不用賣股票，用新資金蓋防空洞。', special: 'event' },
    { year: 2039, ageH: 51, ageW: 53, tag: '緊急金達標', icon: '🛡️', wAsset: 'etf009826', wAdd: 50, hAsset: 'cashH',  hAdd: 50, story: '雙喜臨門！老公鎖定 150 萬緊急備用金，老婆 009826 (410萬) 也正式封倉！', medal: '🛡️ 009826 封倉＋緊急金' },
    { year: 2040, ageH: 52, ageW: 54, tag: '夫妻合築牆', icon: '🏰', wAsset: 'cashW',     wAdd: 50, hAsset: 'cashH',  hAdd: 50, story: '兩人同步存台幣定存！不用賣出一張股票就築起厚實現金牆。' },
    { year: 2041, ageH: 53, ageW: 55, tag: '退休前夕', icon: '🔥', wAsset: 'cashW',     wAdd: 50, hAsset: 'cashH',  hAdd: 50, story: '股市狂飆新聞滿天飛，有人勸你把定存全拿去追高，要堅持嗎？', special: 'event' },
    { year: 2042, ageH: 54, ageW: 56, tag: '靜盈守盤', icon: '💎', wAsset: 'cashW',     wAdd: 50, hAsset: 'cashH',  hAdd: 50, story: '老公定存 300 萬達標！空頭防護水桶已經厚實到讓人睡超安穩。' },
    { year: 2043, ageH: 55, ageW: 57, tag: '收庫圓滿', icon: '🏆', wAsset: 'cashW',     wAdd: 50, hAsset: 'cashH',  hAdd: 0,  story: '2043 退休封庫圓滿！老婆最後一筆定存入庫，準備迎接自由人生！', special: 'finish', medal: '🏆 2043 收庫圓滿' }
  ];

  // 第一章 關鍵年互動抉擇卡 (2~3 選 1)
  const CH1_EVENTS = {
    2027: {
      badge: '2027｜新手上路',
      icon: '💸',
      title: '親戚推薦「年配 10% 高股息神股」！',
      desc: '剛開始執行計畫，聚餐時親戚神秘兮兮說：「幹嘛買 0050 跟存定存？All-in 高配息 ETF 每月領息才爽啊！」老婆有點心動，你們決定？',
      choices: [
        {
          title: '堅持 V8 全球市值型＋定存打底',
          hint: '紀律＋1・長期複利不打折・幸福度 +4',
          effect: { discipline: 1, happy: 4, equityBonus: 1.015 },
          toast: '👍 聰明！總報酬才是關鍵，V8 移除了高股息陷阱，複利更純粹！',
          toastType: 'good'
        },
        {
          title: '拿出一半今年預算跟風買高配息',
          hint: '短期開心 +2，但多繳股息稅且長期少賺',
          effect: { discipline: -1, happy: 2, cashDelta: -18 },
          toast: '😅 領了股息卻賺了股息賠了價差，還被扣了稅金，下次還是照表走吧！',
          toastType: 'warn'
        }
      ]
    },
    2029: {
      badge: '2029｜第一次股災考驗',
      icon: '⛈️',
      title: '新聞頭條：「股市重挫 -20%！末日來了？」',
      desc: '螢幕一片綠油油，帳面蒸發了幾十萬！社群都在喊「快逃啊先賣一趟」。看著紅色下跌數字，夫妻倆決定怎麼辦？',
      choices: [
        {
          title: '關掉看盤軟體，照 V8 計畫逢低照買！',
          hint: '撿便宜累積更多股數・紀律 +1・長期報酬加成',
          effect: { discipline: 1, happy: 3, equityBonus: 1.045 },
          toast: '🌟 買在打折週年慶！事後股市反彈，這波撿便宜幫你們多賺一大筆！',
          toastType: 'good'
        },
        {
          title: '好可怕…今年先暫停扣款觀望',
          hint: '心安一下 (幸福 -2)，但錯過低檔便宜籌碼',
          effect: { discipline: -1, happy: -2, equityBonus: 0.965 },
          toast: '💦 錯過了最低點買進的黃金機會，反彈時少了一截獲利。',
          toastType: 'warn'
        },
        {
          title: '恐慌砍掉 20% 股票逃命！',
          hint: '嚴重破壞複利・賣在阿呆谷・幸福度 -8',
          effect: { discipline: -2, happy: -8, panicSell: 0.12 },
          toast: '😱 賣在最低點後股市馬上 V 轉，夫妻倆懊惱到睡不著…',
          toastType: 'warn'
        }
      ]
    },
    2031: {
      badge: '2031｜主財封頂慶典',
      icon: '👑',
      title: '恭喜！0050 與 VOO 全部封頂達標！',
      desc: '走過 5 年紀律投資，台股 0050 (270萬新投入) 與美股 VOO (240萬新投入) 正式封頂！同時公司發了一筆 25 萬意外獎金，怎麼花最棒？',
      choices: [
        {
          title: '15 萬存進定存牆 ＋ 10 萬去日本溫泉慶功！',
          hint: '現金牆 +15 萬・幸福度 +10（理財生活雙贏）',
          effect: { discipline: 1, happy: 10, cashDelta: 15 },
          toast: '♨️ 慶祝里程碑超重要！有儀式感才走得長遠，還順手加厚了現金牆！',
          toastType: 'good'
        },
        {
          title: '25 萬全數梭哈買股票，完全不慶祝',
          hint: '股票 +25 萬・但太壓抑 幸福度 -6',
          effect: { discipline: 0, happy: -6, equityDelta: 25 },
          toast: '💼 資產衝很快，但老婆小聲說「偶爾也要慶祝一下嘛…」',
          toastType: 'info'
        },
        {
          title: '全部花掉買精品包慶祝封頂！',
          hint: '幸福度 +12・但少了 25 萬複利種子',
          effect: { discipline: 0, happy: 12 },
          toast: '👜 老婆開心到轉圈圈！雖然沒存進帳戶，但心情滿分！',
          toastType: 'info'
        }
      ]
    },
    2032: {
      badge: '2032｜全球啟航',
      icon: '🌍',
      title: '為何要從 0050/VOO 轉買 009826 與 VT？',
      desc: '今年起老婆改買「台股累積型全球 ETF (009826)」、老公改買「全球股票 VT」。這一步藏著 V8 計畫的超強秘密武器，你覺得關鍵是什麼？',
      choices: [
        {
          title: '分散單一國家風險＋009826 免二代健保與股息稅！',
          hint: '答對獲得「聰明節稅紅利」＋資產額外成長！',
          effect: { discipline: 1, happy: 6, equityBonus: 1.025 },
          toast: '🎯 完全正確！不用開海外券商也能買全世界，還省下 2.11% 二代健保與美國遺產稅煩惱！',
          toastType: 'good'
        },
        {
          title: '只是想換個名字聽起來比較帥而已',
          hint: '趣味回答・幸福度 +3・仍照計畫買入',
          effect: { discipline: 0, happy: 3 },
          toast: '😄 哈哈！除了名字帥，它其實還能幫你們全球分散＋省下大筆配息稅金喔！',
          toastType: 'info'
        }
      ]
    },
    2035: {
      badge: '2035｜第 10 年生活平衡',
      icon: '✈️',
      title: '結婚紀念日：夢想中的歐洲 14 天旅行！',
      desc: '已經默默執行計畫 10 年了！資產滾得很有感，老婆提議：「趁現在體力正好，去趟歐洲度蜜月吧！預算大概 30 萬。」',
      choices: [
        {
          title: '出發！用這年股息與存款安排精緻歐洲行',
          hint: '現金/資產 -25 萬・夫妻幸福度 +14 ❤️',
          effect: { discipline: 0, happy: 14, cashDelta: -25 },
          toast: '🗼 在巴黎鐵塔下乾杯！老婆覺得「有計畫的理財真的讓生活變美好了！」',
          toastType: 'good'
        },
        {
          title: '精打細算改去沖繩 5 天，省下 20 萬繼續投資',
          hint: '幸福度 +6・額外加碼全球 ETF +20 萬',
          effect: { discipline: 1, happy: 6, equityDelta: 20 },
          toast: '🏝️ 碧海藍天又兼顧複利，CP 值爆表的夫妻小旅行！',
          toastType: 'good'
        },
        {
          title: '不行！退休前通通不准出國花錢',
          hint: '省錢最大化，但夫妻幸福度 -12 💔',
          effect: { discipline: 0, happy: -12, cashDelta: 10 },
          toast: '🌧️ 老婆覺得理財計畫像在坐牢，熱情大降溫…記得適度犒賞自己喔！',
          toastType: 'warn'
        }
      ]
    },
    2038: {
      badge: '2038｜築牆養氣啟動',
      icon: '🧱',
      title: '開始蓋「空頭現金牆」的真正用意！',
      desc: '距離退休只剩 6 年！V8 計畫從今年開始把新資金存成台幣定存，而不是賣掉原本的股票。為什麼要這麼做？',
      choices: [
        {
          title: '免賣股零交易摩擦，提前準備「退休股災保命水桶」！',
          hint: '開啟雙倍築牆效率：定存額外 +30 萬・紀律 +1',
          effect: { discipline: 1, happy: 6, cashDelta: 30 },
          toast: '🛡️ 太懂了！退休後遇到股災就喝這個水桶，完全不用被迫賤賣股票！',
          toastType: 'good'
        },
        {
          title: '定存利息才 1.5% 太低了，偷改去買股票衝最後一波！',
          hint: '股票 +40 萬，但現金牆變薄（第二章遇到股災會很危險！）',
          effect: { discipline: -2, happy: -2, skipCashWall: true, equityDelta: 40 },
          toast: '⚠️ 雖然股票多了一點，但少了現金水桶護盾，退休前幾年若遇大跌會被迫流血賣股！',
          toastType: 'warn'
        }
      ]
    },
    2041: {
      badge: '2041｜退休前最後誘惑',
      icon: '🔥',
      title: '全民瘋 AI 狂牛！鄰居靠融資大賺 50%！',
      desc: '只剩兩年就要退休了！市場熱到發燙，同事炫耀把定存解約去開槓桿半年翻倍。看著帳戶裡厚厚的台幣定存牆，你決定？',
      choices: [
        {
          title: '笑看風雲！守住現金牆與紀律，準備開心退休',
          hint: '紀律 +1・幸福度 +8・定存牆穩穩長大 (+20萬)',
          effect: { discipline: 1, happy: 8, cashDelta: 20 },
          toast: '🧘 穩如泰山！結果隔年市場修正，開槓桿的同事畢業，你們照樣安心倒數退休！',
          toastType: 'good'
        },
        {
          title: '心癢難耐，拿 80 萬定存去追高賺快錢！',
          hint: '高風險！可能虧掉一半現金牆、幸福度 -10',
          effect: { discipline: -2, happy: -10, cashDelta: -80, equityDelta: 35 },
          toast: '💥 追在最高點慘套牢！幸好只動了一部分，深刻體會退休前守住本金多重要！',
          toastType: 'warn'
        }
      ]
    }
  };

  // 第二章：預設跳關起手退休資產 (V8 2043 預估值，單位：萬)
  const CH2_DEFAULTS = {
    merged: {
      label: '夫妻合體',
      total: 4892.5,
      stock: 4356.4,
      cash: 536.1,
      emergencyLock: 150.0, // 鎖死緊急金，可用水桶 = 386.1 萬
      divYieldOnStock: 0.02013, // ~87.7 萬/年自然息
      startAgeH: 56,
      startAgeW: 58
    },
    wife: {
      label: '老婆獨立帳戶',
      total: 2806.4,
      stock: 2600.3,
      cash: 206.1,
      emergencyLock: 50.0,  // 可用水桶 = 156.1 萬
      divYieldOnStock: 0.02378, // 0050 3.2% + 009826 0%
      startAgeH: 56,
      startAgeW: 58
    },
    husband: {
      label: '老公獨立帳戶',
      total: 2086.1,
      stock: 1756.1,
      cash: 330.0,
      emergencyLock: 100.0, // 可用水桶 = 230.0 萬
      divYieldOnStock: 0.01018, // VOO 0.91% + VT 1.26%
      startAgeH: 56,
      startAgeW: 58
    }
  };

  // 4 大退休情境真實 30 年數據 + 第 5 關「隨機平行宇宙」盲盒
  const SCENARIOS = [
    {
      id: 'bull',
      name: '早期大牛市榮景',
      stars: '★☆☆☆ 輕鬆',
      tag: '環遊世界爽領模式',
      happyStress: 0.75,
      expenseScale: 0.90,
      startHappyOffset: 5,
      desc: '退休前 10 年狂漲！體驗 GK 多次「繁榮加薪 +10%」，壓力輕鬆、充滿奢華圓夢選擇！',
      returns: [0.1726, 0.2108, 0.1344, 0.1535, -0.0471, 0.1822, 0.1153, 0.1439, 0.0866, 0.1057, -0.1139, 0.1344, 0.0771, 0.0675, -0.0757, 0.1057, 0.058, 0.0771, -0.0948, 0.1153, 0.0675, 0.0484, 0.0771, -0.0566, 0.0866, 0.058, 0.0675, 0.0484, 0.058, 0.0484],
      cpi:     [0.02,0.02,0.02,0.02,0.02,0.02,0.02,0.02,0.02,0.02,0.02,0.02,0.02,0.02,0.02,0.02,0.02,0.02,0.02,0.02,0.02,0.02,0.02,0.02,0.02,0.02,0.02,0.02,0.02,0.02]
    },
    {
      id: 'normal',
      name: '穩健常態震盪',
      stars: '★★☆☆ 標準',
      tag: '最貼近現實日常',
      happyStress: 1.0,
      expenseScale: 1.0,
      startHappyOffset: 0,
      desc: '有漲有跌、長期 6.5% 穩健成長。各項支出與心理壓力均衡，最貼近現實退休節奏！',
      returns: [0.0962, 0.1153, -0.0757, 0.1439, 0.0866, 0.0675, -0.1044, 0.163, 0.1057, 0.0771, 0.1248, -0.1235, 0.1822, 0.0962, 0.0675, 0.1153, -0.0853, 0.1535, 0.0866, 0.058, 0.1344, -0.0948, 0.163, 0.0962, 0.0771, 0.1057, -0.0853, 0.1439, 0.0866, 0.0771],
      cpi:     [0.02,0.02,0.02,0.02,0.02,0.02,0.02,0.02,0.02,0.02,0.02,0.02,0.02,0.02,0.02,0.02,0.02,0.02,0.02,0.02,0.02,0.02,0.02,0.02,0.02,0.02,0.02,0.02,0.02,0.02]
    },
    {
      id: 'hist1997',
      name: '1997 歷史復刻',
      stars: '★★★☆ 進階',
      tag: '網路泡沫＋金融海嘯',
      happyStress: 1.25,
      expenseScale: 1.15,
      startHappyOffset: -2,
      desc: '重演 2000 科技崩盤與 2008 金融海嘯 (-36%)！事件壓力與物價支出同步升級！',
      returns: [0.1153, -0.0471, 0.2299, -0.2477, -0.0184, -0.1617, 0.2872, 0.1057, 0.0866, 0.1822, 0.0771, -0.3623, 0.4305, 0.1153, -0.1044, 0.1344, 0.163, 0.0771, -0.0375, 0.1057, 0.1822, -0.0757, 0.2395, 0.2013, 0.1917, -0.1713, 0.2204, 0.2299, 0.1344, 0.1535],
      cpi:     [0.009, 0.017, 0.002, 0.013, 0.0, -0.002, -0.003, 0.016, 0.023, 0.006, 0.018, 0.035, -0.009, 0.01, 0.014, 0.019, 0.008, 0.012, -0.003, 0.014, 0.006, 0.014, 0.006, -0.002, 0.02, 0.03, 0.025, 0.022, 0.02, 0.018]
    },
    {
      id: 'blackswan',
      name: '極端黑天鵝',
      stars: '★★★★ 地獄',
      tag: '早期連崩＋失落十年',
      happyStress: 1.45,
      expenseScale: 1.30,
      startHappyOffset: -6,
      desc: '開局連崩＋高壓支出 (壓力 1.45x)！傳統固定 4% 第 14 年破產，考驗極限求生！',
      returns: [-0.2286, -0.1522, 0.0389, -0.133, 0.0675, -0.0757, 0.0484, -0.1139, 0.0962, 0.0389, 0.1344, 0.1057, -0.0471, 0.1248, 0.0962, 0.0866, -0.0566, 0.1439, 0.0962, 0.0771, 0.1153, -0.0375, 0.1248, 0.0962, 0.0771, 0.1057, -0.0566, 0.1248, 0.0866, 0.0771],
      cpi:     [0.035, 0.032, 0.028, 0.026, 0.025, 0.024, 0.022, 0.024, 0.022, 0.02, 0.02, 0.02, 0.02, 0.02, 0.02, 0.02, 0.02, 0.02, 0.02, 0.02, 0.02, 0.02, 0.02, 0.02, 0.02, 0.02, 0.02, 0.02, 0.02, 0.02]
    },
    {
      id: 'random',
      name: '隨機平行宇宙',
      stars: '🎲 未知盲盒',
      tag: '每次開局全新 30 年劇本',
      happyStress: 1.15,
      expenseScale: 1.10,
      startHappyOffset: 0,
      isProcedural: true,
      desc: '完全未知的平行時空！每次點進去都會即時隨機生成全新 30 年牛熊震盪與通膨走勢，絕不重複！',
      returns: [],
      cpi: []
    }
  ];

  // 即時生成「第 5 關：隨機平行宇宙」30 年牛熊劇本
  function generateRandomScenario() {
    const archetypes = [
      { label: '雙峰雲霄飛車', crashYears: [4, 15], boomYears: [1, 6, 17], baseMean: 0.085, vol: 0.15, cpiBase: 0.022 },
      { label: '中場黑天鵝突襲', crashYears: [9, 10], boomYears: [2, 12, 13], baseMean: 0.078, vol: 0.14, cpiBase: 0.025 },
      { label: '先苦後甘大逆轉', crashYears: [0, 2], boomYears: [4, 5, 11], baseMean: 0.075, vol: 0.13, cpiBase: 0.024 },
      { label: '高通膨震盪紀元', crashYears: [3, 11, 20], boomYears: [6, 14], baseMean: 0.090, vol: 0.14, cpiBase: 0.036 },
      { label: '奇蹟長多慢牛', crashYears: [7, 18], boomYears: [0, 3, 9, 19], baseMean: 0.095, vol: 0.12, cpiBase: 0.019 }
    ];
    const pick = archetypes[Math.floor(Math.random() * archetypes.length)];
    const returns = [];
    const cpi = [];

    for (let i = 0; i < 30; i++) {
      let r = pick.baseMean + (Math.random() * 2 - 1) * pick.vol;
      if (pick.crashYears.includes(i)) {
        r = -(0.16 + Math.random() * 0.18); // -16% ~ -34%
      } else if (pick.boomYears.includes(i)) {
        r = 0.15 + Math.random() * 0.16;    // +15% ~ +31%
      } else if (Math.random() < 0.22) {
        r = -(0.04 + Math.random() * 0.10);
      }
      returns.push(Number(r.toFixed(4)));
      const c = Math.max(0.005, Math.min(0.055, pick.cpiBase + (Math.random() * 0.016 - 0.008)));
      cpi.push(Number(c.toFixed(4)));
    }

    return {
      id: 'random',
      name: '隨機平行宇宙',
      secretArchetype: pick.label,
      stars: '🎲 未知盲盒',
      tag: `神秘劇本・${pick.label}`,
      happyStress: 1.15,
      expenseScale: 1.10,
      startHappyOffset: 0,
      isProcedural: true,
      desc: `本局抽中平行宇宙劇本【${pick.label}】！`,
      returns,
      cpi
    };
  }

  // 第二章 互動事件 (依情境與退休年份觸發)
  function getCh2Event(scenarioId, yearIndex) {
    // yearIndex: 1..30 (Year 1 = 2044)
    if (scenarioId === 'blackswan') {
      if (yearIndex === 2) {
        return {
          badge: '第 2 年・黑天鵝連擊',
          icon: '🦢',
          title: '剛退休連兩年大跌！新聞喊退休族完蛋了',
          desc: '第 1 年跌 23%、第 2 年再跌 15%！還好你們有「台幣定存空頭水桶」＋「GK 動態防禦」。現在要怎麼度過？',
          choices: [
            {
              title: '啟動空頭水桶護盾＋GK 微調 -10% 預算',
              hint: '完全不賣便宜股票！國內小旅行照樣開心 (幸福 -3)',
              effect: { mode: 'gk_shield', happy: -3 },
              toast: '🛡️ 完美防禦！水桶幫你們擋掉所有賣股損失，靜待黎明！',
              toastType: 'good'
            },
            {
              title: '拒絕減薪！硬照原預算花錢＋把股票砍出來補',
              hint: '幸福 +2，但被迫低點賤賣股票 (-12% 資產元氣)',
              effect: { mode: 'overspend', assetFactor: 0.88, happy: 2 },
              toast: '⚠️ 剛退休就在底部賣股是退休殺手！資產元氣大傷！',
              toastType: 'warn'
            }
          ]
        };
      }
      if (yearIndex === 8) {
        return {
          badge: '第 8 年・失落十年低谷',
          icon: '🌧️',
          title: '漫長盤整第 8 年，心態大考驗！',
          desc: '市場已經低迷好久，身邊採用「傳統固定 4%」的朋友退休金快燒光了！你們雖然靠 GK 撐住，但生活稍微省了一點。',
          choices: [
            {
              title: '彼此打氣！享受免費散步、烹飪與書友生活',
              hint: '守住 GK 紀律・夫妻心態回血 (幸福 +10)',
              effect: { happy: 10 },
              toast: '❤️ 兩個人在一起，簡單日子也能過得很甜！曙光快來了！',
              toastType: 'good'
            },
            {
              title: '乾脆全部股票出清轉定存，再也不看股市了！',
              hint: '⚠️ 失去未來 20 年復甦複利！長期極可能提早破產',
              effect: { panicAllCash: true, happy: -10 },
              toast: '😱 賣在黎明前最黑暗的一刻！接下來股市回溫你們完全沒跟到…',
              toastType: 'warn'
            }
          ]
        };
      }
      if (yearIndex === 14) {
        return {
          badge: '第 14 年・歷史性分水嶺',
          icon: '👻',
          title: '見證奇蹟！傳統固定 4% 幽靈在此年破產！',
          desc: '同一筆退休金，如果當初採用「死板固定 4% 提領」，今年已經正式歸零破產！而你們靠著空頭水桶＋GK 動態調節穩穩活下來，現在股市也全面回暖了！',
          choices: [
            {
              title: '開香檳慶祝「黑天鵝生還」！重啟年度旅遊基金',
              hint: '幸福度 +15 ❤️・士氣大振！',
              effect: { happy: 15 },
              toast: '🥂 這就是 V8 計畫＋GK 動態提領的威力！最慘劇本都打不倒你們！',
              toastType: 'good'
            }
          ]
        };
      }
    }

    if (scenarioId === 'hist1997') {
      if (yearIndex === 4) {
        return {
          badge: '第 4 年・2000 科技泡沫重現',
          icon: '💻',
          title: '科技股泡沫破裂！今年重挫近 -25%',
          desc: '網路泡沫來襲，股市急殺！還好你們早就把資產全球分散到 0050/009826/VOO/VT，還留了厚厚的台幣定存水桶。',
          choices: [
            {
              title: '喝定存水桶＋照 GK 規則冷靜應對',
              hint: '零賣股扛下暴跌・幸福度 +2',
              effect: { happy: 2 },
              toast: '🛡️ 有水桶就是安心！別人在恐慌，你們照樣喝咖啡看海！',
              toastType: 'good'
            },
            {
              title: '太焦慮了，把今年提領砍半過苦日子',
              hint: '多省一點錢 (+60萬)，但夫妻壓力山大 (幸福 -14)',
              effect: { cashBonus: 60, happy: -14 },
              toast: '😥 其實不用這麼省啦！GK 最多只微調 -10% 就很安全了！',
              toastType: 'warn'
            }
          ]
        };
      }
      if (yearIndex === 12) {
        return {
          badge: '第 12 年・2008 金融海嘯大魔王',
          icon: '🌊',
          title: '百年一遇金融海嘯！單年暴跌 -36%！',
          desc: '雷曼兄弟倒閉級別的超級股災！所有資產瞬間縮水超過三分之一，這場大魔王考驗怎麼接招？',
          choices: [
            {
              title: '相信 GK 防禦＋定存水桶，死都不在底部賣股！',
              hint: '完美保留全部股數，準備迎接隔年 +43% 暴力反彈！',
              effect: { happy: 4 },
              toast: '🏆 撐住了！隔年大反彈 +43% 直接讓你們資產滿血復活！',
              toastType: 'good'
            },
            {
              title: '嚇破膽，先砍賣 25% 股票避險…',
              hint: '大幅錯過隔年反彈 (-18% 資產)・幸福度 -10',
              effect: { assetFactor: 0.82, happy: -10 },
              toast: '💔 賣在海嘯最低谷，隔年狂漲 +43% 只能乾瞪眼…',
              toastType: 'warn'
            }
          ]
        };
      }
    }

    if (scenarioId === 'bull') {
      if (yearIndex === 4) {
        return {
          badge: '第 4 年・GK 繁榮加薪觸發！',
          icon: '🥂',
          title: '大牛市狂飆！GK 通知你們「強制加薪 +10%」',
          desc: '退休前四年股市天天創新高，提領率跌破 3.6% 繁榮護欄！固定 4% 會害你們留一億沒花完，但 GK 要你們多花錢享受人生！',
          choices: [
            {
              title: '聽 GK 的！搭商務艙展開南歐＋北歐夢幻之旅！',
              hint: '幸福度 +16 ❤️・享受大牛市紅利！',
              effect: { happy: 16 },
              toast: '✈️ 太爽啦！趁 60 歲體力最好時把錢花在珍貴回憶上，資產還是越滾越多！',
              toastType: 'good'
            },
            {
              title: '捨不得花，繼續過超節儉生活',
              hint: '資產更膨脹，但人生幸福度 -8',
              effect: { happy: -8 },
              toast: '💰 錢存成一座山卻沒享受，別忘記理財是為了讓生活更幸福喔！',
              toastType: 'info'
            }
          ]
        };
      }
    }

    // 共通的溫馨退休生活事件 (適用所有情境)
    if (yearIndex === 6) {
      return {
        badge: '第 6 年・退休新嗜好',
        icon: '🎨',
        title: '夫妻一起開啟退休圓夢清單！',
        desc: '退休生活邁入第 6 年，兩人時間超充裕！老婆想一起報名烹飪＋攝影課，老公想去學高爾夫或重機旅遊。',
        choices: [
          {
            title: '兩人一起報名雙人興趣班＋全台秘境自駕遊！',
            hint: '在年度預算內開心玩・幸福度 +10 ❤️',
            effect: { happy: 10 },
            toast: '📸 拍了滿滿合照！退休後的日子比上班時精彩十倍！',
            toastType: 'good'
          },
          {
            title: '升級居家健康配備＋深度健檢，投資健康長壽',
            hint: '花費 30 萬・健康滿點 幸福度 +12 ❤️',
            effect: { cashBonus: -30, happy: 12 },
            toast: '💪 身體健康就是退休後報酬率最高的資產！',
            toastType: 'good'
          }
        ]
      };
    }

    if (yearIndex === 16) {
      return {
        badge: '第 16 年・GK 黃金解鎖！',
        icon: '🔓',
        title: '最後 15 年規則啟動：「減薪護欄正式關閉！」',
        desc: '來到退休第 16 年（老公 71・老婆 73），依照 GK 規則，最後 15 年「不再觸發 -10% 減薪護欄」，可以更從容地把資產花在自己身上！',
        choices: [
          {
            title: '太安心了！安排豪華郵輪之旅慶祝黃金歲月',
            hint: '幸福度 +12 ❤️・自在享受下半場！',
            effect: { happy: 12 },
            toast: '🚢 在甲板看夕陽！這就是提早做好退休規劃的底氣！',
            toastType: 'good'
          },
          {
            title: '幫定存水桶補滿備用醫療與長照金',
            hint: '水桶加厚 +40 萬・安心感滿分 (幸福 +7)',
            effect: { cashBonus: 40, happy: 7 },
            toast: '🏥 醫療與長照資金準備妥當，完全不擔心突發狀況！',
            toastType: 'good'
          }
        ]
      };
    }

    if (yearIndex === 23) {
      return {
        badge: '第 23 年・銀髮健康與傳承',
        icon: '🩺',
        title: '歲月靜好：突發牙科／醫療自費支出 45 萬',
        desc: '年近八旬，難免遇到一筆 45 萬的高品質自費醫療支出。看著帳戶裡穩健的現金牆，你們決定？',
        choices: [
          {
            title: '豪邁用最好的醫療照顧！錢就是用來保護自己的',
            hint: '支出 45 萬・身體康復 幸福度 +10 ❤️',
            effect: { cashBonus: -45, happy: 10 },
            toast: '✨ 很快就恢復活力！老婆感動地說：「還好我們當初有乖乖存退休金！」',
            toastType: 'good'
          },
          {
            title: '省錢忍痛選最陽春方案',
            hint: '只花 10 萬，但恢復慢且不舒服 (幸福 -10)',
            effect: { cashBonus: -10, happy: -10 },
            toast: '😣 錢留著沒照顧好自己反而受苦，記得要善待自己喔！',
            toastType: 'warn'
          }
        ]
      };
    }

    return null;
  }

  return {
    INITIAL_ASSETS,
    ASSET_RATES,
    CH1_SCHEDULE,
    CH1_EVENTS,
    CH2_DEFAULTS,
    SCENARIOS,
    generateRandomScenario,
    getCh2Event
  };
})();
