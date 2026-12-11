// ============================================================
// AssetPoly v2.0 — 本機成就圖鑑、15格通關徽章牆與探索紀錄 (localStorage)
// ============================================================
window.TrophyStore = (function () {
  const STORAGE_KEY = 'assetpoly_v2_profile';

  const ALL_TITLES = [
    { id: 'ch1_s',         icon: '👑', name: 'S 級築夢傳奇',       desc: '以 S 評級完成第一章 18 年累積計畫' },
    { id: 'wife_queen',    icon: '👸', name: '台股獨行女王',       desc: '使用「老婆獨立」視角成功通關任一退休關卡' },
    { id: 'husband_god',   icon: '🦅', name: '美股封倉戰神',       desc: '使用「老公獨立」視角成功通關任一退休關卡' },
    { id: 'couple_dream',  icon: '💑', name: '同心築夢模範夫妻',   desc: '使用「夫妻合體」視角成功通關任一退休關卡' },
    { id: 'blackswan_win', icon: '🛡️', name: '黑天鵝不敗守護神',   desc: '在 ★★★★ 極端黑天鵝關卡撐滿 30 年通關' },
    { id: 'bull_master',   icon: '✈️', name: '環遊世界享樂大師',   desc: '在 ★ 早期大牛市觸發多次加薪並通關' },
    { id: 'hist1997_win',  icon: '🌊', name: '穿越海嘯生活家',     desc: '在 ★★★ 1997 歷史復刻關卡安全通關' },
    { id: 'random_win',    icon: '🎲', name: '平行宇宙倖存者',     desc: '征服第 5 關「隨機平行宇宙」盲盒關卡' },
    { id: 'lucky_star',    icon: '🍀', name: '大富翁天選歐皇',     desc: '在單局中觸發 2 次以上「🎲 機率開獎」大成功' },
    { id: 'happy_max',     icon: '❤️', name: '滿分幸福生活家',     desc: '以幸福度 95 分以上完成 30 年退休冒險' },
    { id: 'bucket_hero',   icon: '🏰', name: '鋼鐵水桶建築師',     desc: '單局靠空頭水桶護盾擋災達 5 次以上' },
    { id: 'all_scenarios', icon: '🏆', name: '全關卡制霸傳說',     desc: '在 5 大退休關卡皆至少通關 1 次' }
  ];

  function defaultProfile() {
    return {
      runs: 0,
      clears: {},        // key: `${perspective}_${scenarioId}` -> { bestWealth, count, lastDate }
      titles: [],        // unlocked title IDs
      seenEvents: []     // discovered event IDs
    };
  }

  function load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaultProfile();
      const parsed = JSON.parse(raw);
      return Object.assign(defaultProfile(), parsed);
    } catch (e) {
      return defaultProfile();
    }
  }

  function save(prof) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(prof));
    } catch (e) {
      // Ignore private browsing quota errors
    }
  }

  function recordRunStart() {
    const prof = load();
    prof.runs += 1;
    save(prof);
  }

  function recordEventSeen(eventId) {
    if (!eventId) return;
    const prof = load();
    if (!prof.seenEvents.includes(eventId)) {
      prof.seenEvents.push(eventId);
      save(prof);
    }
  }

  function unlockTitle(titleId) {
    const prof = load();
    if (!prof.titles.includes(titleId)) {
      prof.titles.push(titleId);
      save(prof);
      return ALL_TITLES.find(t => t.id === titleId) || null;
    }
    return null;
  }

  function recordCh1Clear(rank) {
    const newlyUnlocked = [];
    if (rank === 'S') {
      const t = unlockTitle('ch1_s');
      if (t) newlyUnlocked.push(t);
    }
    return newlyUnlocked;
  }

  function recordCh2Clear(state) {
    const prof = load();
    const key = `${state.perspective}_${state.scenario.id}`;
    const endWealth = Math.round(state.stock + state.cash);
    const prev = prof.clears[key];
    prof.clears[key] = {
      bestWealth: prev ? Math.max(prev.bestWealth, endWealth) : endWealth,
      count: prev ? prev.count + 1 : 1
    };
    save(prof);

    const newlyUnlocked = [];
    const tryUnlock = (id) => {
      const t = unlockTitle(id);
      if (t) newlyUnlocked.push(t);
    };

    if (state.perspective === 'wife') tryUnlock('wife_queen');
    if (state.perspective === 'husband') tryUnlock('husband_god');
    if (state.perspective === 'merged') tryUnlock('couple_dream');

    if (state.scenario.id === 'blackswan') tryUnlock('blackswan_win');
    if (state.scenario.id === 'bull') tryUnlock('bull_master');
    if (state.scenario.id === 'hist1997') tryUnlock('hist1997_win');
    if (state.scenario.id === 'random') tryUnlock('random_win');

    if ((state.luckWins || 0) >= 2) tryUnlock('lucky_star');
    if (state.happy >= 95) tryUnlock('happy_max');
    if (state.bucketSaves >= 5) tryUnlock('bucket_hero');

    // Check if all 5 scenario IDs cleared across any perspective
    const updated = load();
    const scenarioIds = ['bull', 'normal', 'hist1997', 'blackswan', 'random'];
    const clearedScenarios = scenarioIds.filter(scId =>
      Object.keys(updated.clears).some(k => k.endsWith('_' + scId))
    );
    if (clearedScenarios.length === scenarioIds.length) {
      tryUnlock('all_scenarios');
    }

    return newlyUnlocked;
  }

  function isCleared(perspective, scenarioId) {
    const prof = load();
    return Boolean(prof.clears[`${perspective}_${scenarioId}`]);
  }

  function resetAll() {
    save(defaultProfile());
  }

  return {
    ALL_TITLES,
    load,
    recordRunStart,
    recordEventSeen,
    unlockTitle,
    recordCh1Clear,
    recordCh2Clear,
    isCleared,
    resetAll
  };
})();
