// ============================================================
// AssetPoly v2.0 — 財務與隨機大富翁模擬引擎
// 整合：角色專屬卡池、隨機棋盤特殊格、時代詞綴、難度連動、機率開獎、平行宇宙盲盒
// ============================================================
window.GameEngine = (function () {
  const D = window.ASSET_DATA;
  const Lib = window.EVENT_LIBRARY;

  function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
  }

  // ---- 隨機在棋盤上撒下大富翁功能格 (chance / fate / dream / bonus / event) ----
  function generateBoardTileKinds(totalSteps, count, guaranteedSteps = {}) {
    const kinds = Object.assign({}, guaranteedSteps);
    const poolTypes = ['chance', 'fate', 'dream', 'bonus', 'event', 'chance', 'fate', 'dream'];
    const candidates = [];
    // 避開起點 (0) 與終點 (totalSteps - 1) 及已指定格
    for (let i = 1; i < totalSteps - 1; i++) {
      if (!kinds[i]) candidates.push(i);
    }
    // Fisher-Yates 洗牌挑位置，盡量避免緊鄰兩格都塞事件
    for (let i = candidates.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [candidates[i], candidates[j]] = [candidates[j], candidates[i]];
    }
    let placed = Object.keys(kinds).length;
    for (const pos of candidates) {
      if (placed >= count) break;
      if (kinds[pos - 1] || kinds[pos + 1]) continue;
      kinds[pos] = poolTypes[placed % poolTypes.length];
      placed++;
    }
    return kinds;
  }

  // ==================== 第一章狀態與模擬 (2026–2043) ====================
  function createCh1State(perspective) {
    const a = Object.assign({}, D.INITIAL_ASSETS);
    if (perspective === 'wife') {
      a.etfVOO = 0; a.etfVT = 0; a.cashH = 0;
    } else if (perspective === 'husband') {
      a.etf0050 = 0; a.etf009826 = 0; a.cashW = 0;
    }

    const modifier = Lib.pickRandomModifier();
    // 18 格裡隨機安排 7~8 個大富翁特殊事件格 (位置與類型每局洗牌！)
    const tileKinds = generateBoardTileKinds(D.CH1_SCHEDULE.length, 7 + Math.floor(Math.random() * 2));
    const eventMap = Lib.buildRunEventMap(1, perspective, null, tileKinds);

    // 依角色設定不同起始幸福微調，增加角色特色
    const baseHappy = perspective === 'wife' ? 86 : (perspective === 'husband' ? 84 : 85);

    return {
      chapter: 1,
      perspective,
      modifier,
      tileKinds,
      eventMap,
      stepIndex: 0, // 0..17 (2026..2043)
      assets: a,
      happy: baseHappy,
      discipline: 0,
      luckWins: 0,
      skipCashWall: false,
      medals: [],
      totalContributed: 0,
      finished: false
    };
  }

  function getCh1Summary(state) {
    const a = state.assets;
    const wifeTotal = a.etf0050 + a.etf009826 + a.cashW;
    const husbandTotal = a.etfVOO + a.etfVT + a.cashH;
    const total = wifeTotal + husbandTotal;
    const totalCash = a.cashW + a.cashH;
    const totalStock = total - totalCash;
    const lock = state.perspective === 'merged' ? 150 : (state.perspective === 'husband' ? 100 : 50);
    const usableBucket = Math.max(0, totalCash - lock);
    const divBonus = state.modifier?.divBonus || 0;
    const cashRate = 0.015 + (state.modifier?.cashRateBonus || 0);

    const annualDiv =
      a.etf0050 * (D.ASSET_RATES.etf0050.div + divBonus) +
      a.etf009826 * D.ASSET_RATES.etf009826.div +
      a.etfVOO * (D.ASSET_RATES.etfVOO.div + divBonus) +
      a.etfVT * (D.ASSET_RATES.etfVT.div + divBonus) +
      totalCash * cashRate;
    const gkInitialAnnual = total * 0.045;
    const gap = Math.max(1, gkInitialAnnual - annualDiv);
    const bearYears = usableBucket / gap;

    let rank = 'B';
    if (state.discipline >= 2 && usableBucket >= lock * 0.85 && state.happy >= 72) rank = 'S';
    else if (state.discipline >= 0 && total >= (state.perspective === 'merged' ? 4100 : state.perspective === 'wife' ? 2350 : 1750)) rank = 'A';
    else if (state.discipline < -2 || usableBucket < 40) rank = 'C';

    return {
      wifeTotal,
      husbandTotal,
      total,
      totalCash,
      totalStock,
      emergencyLock: lock,
      usableBucket,
      annualDiv,
      divYieldOnStock: totalStock > 0 ? annualDiv / totalStock : 0.02,
      bearYears,
      rank
    };
  }

  // 推進第一章 1 年 (stepIndex 0 -> 1 .. 17)
  function advanceCh1Year(state) {
    if (state.stepIndex >= D.CH1_SCHEDULE.length - 1) {
      state.finished = true;
      return null;
    }
    state.stepIndex += 1;
    const row = D.CH1_SCHEDULE[state.stepIndex];
    const a = state.assets;
    const mod = state.modifier;

    // 1. 複利成長（加入輕微隨機景氣浮動 ±3.5% + 時代詞綴加成，每局數字都有生動感！）
    const yearNoise = (Math.random() * 2 - 1) * 0.035;
    for (const key of Object.keys(a)) {
      if (a[key] > 0) {
        const isCash = key === 'cashW' || key === 'cashH';
        const baseRet = D.ASSET_RATES[key].ret;
        const rate = isCash
          ? baseRet + (mod.cashRateBonus || 0)
          : baseRet + (mod.stockBonus || 0) + yearNoise;
        a[key] = Math.max(0, a[key] * (1 + rate));
      }
    }

    // 2. 依視角加入當年度 V8 計畫投入金額
    let addedW = 0;
    let addedH = 0;
    let wTarget = row.wAsset;
    let hTarget = row.hAsset;

    if (state.skipCashWall) {
      if (wTarget === 'cashW') wTarget = 'etf009826';
      if (hTarget === 'cashH') hTarget = 'etfVT';
    }

    if (state.perspective === 'merged' || state.perspective === 'wife') {
      if (row.wAdd > 0) {
        a[wTarget] += row.wAdd;
        addedW = row.wAdd;
      }
    }
    if (state.perspective === 'merged' || state.perspective === 'husband') {
      if (row.hAdd > 0) {
        a[hTarget] += row.hAdd;
        addedH = row.hAdd;
      }
    }
    state.totalContributed += addedW + addedH;

    // 3. 里程碑勳章
    let newMedal = null;
    if (row.medal && !state.medals.includes(row.medal)) {
      state.medals.push(row.medal);
      newMedal = row.medal;
      state.happy = clamp(state.happy + 2, 0, 100);
    }

    // 4. 檢查本局洗牌後的隨機事件
    const rawEv = state.eventMap[state.stepIndex] || null;
    const event = rawEv ? Lib.materializeEvent(rawEv, {
      perspective: state.perspective,
      modifier: state.modifier,
      expenseScale: 1.0,
      happyStress: 1.0
    }) : null;

    if (state.stepIndex === D.CH1_SCHEDULE.length - 1) {
      state.finished = true;
    }

    return {
      row,
      addedW,
      addedH,
      wTarget,
      hTarget,
      newMedal,
      tileKind: state.tileKinds[state.stepIndex] || null,
      event
    };
  }

  function applyCh1Effect(state, effect) {
    const a = state.assets;
    if (!effect) return;
    if (effect.discipline) state.discipline += effect.discipline;
    if (effect.happy) state.happy = clamp(state.happy + effect.happy, 5, 100);

    if (effect.equityBonus) {
      a.etf0050 *= effect.equityBonus;
      a.etf009826 *= effect.equityBonus;
      a.etfVOO *= effect.equityBonus;
      a.etfVT *= effect.equityBonus;
    }
    if (effect.panicSell) {
      const f = 1 - effect.panicSell;
      a.etf0050 *= f;
      a.etf009826 *= f;
      a.etfVOO *= f;
      a.etfVT *= f;
    }
    if (effect.cashDelta) {
      const d = effect.cashDelta;
      if (state.perspective === 'wife') {
        a.cashW = Math.max(0, a.cashW + d);
      } else if (state.perspective === 'husband') {
        a.cashH = Math.max(0, a.cashH + d);
      } else {
        a.cashH = Math.max(0, a.cashH + d * 0.55);
        a.cashW = Math.max(0, a.cashW + d * 0.45);
      }
    }
    if (effect.equityDelta) {
      const d = effect.equityDelta;
      if (state.perspective === 'wife') {
        a.etf009826 = Math.max(0, a.etf009826 + d);
      } else if (state.perspective === 'husband') {
        a.etfVT = Math.max(0, a.etfVT + d);
      } else {
        a.etf009826 = Math.max(0, a.etf009826 + d * 0.5);
        a.etfVT = Math.max(0, a.etfVT + d * 0.5);
      }
    }
    if (effect.skipCashWall) {
      state.skipCashWall = true;
    }
  }

  // ==================== 第二章狀態與 GK 模擬 (2044–2073) ====================
  function createCh2State(scenarioId, perspective, carryFromCh1) {
    const scenario = scenarioId === 'random'
      ? D.generateRandomScenario()
      : (D.SCENARIOS.find(s => s.id === scenarioId) || D.SCENARIOS[1]);

    const preset = D.CH2_DEFAULTS[perspective] || D.CH2_DEFAULTS.merged;
    const modifier = Lib.pickRandomModifier();

    let startStock = preset.stock;
    let startCash = preset.cash;
    let emergencyLock = preset.emergencyLock;
    let divYield = preset.divYieldOnStock;
    let startHappy = clamp(88 + (scenario.startHappyOffset || 0), 65, 96);

    if (carryFromCh1 && carryFromCh1.perspective === perspective) {
      const s = getCh1Summary(carryFromCh1);
      startStock = Math.max(100, s.totalStock);
      startCash = Math.max(0, s.totalCash);
      emergencyLock = s.emergencyLock;
      divYield = clamp(s.divYieldOnStock, 0.008, 0.038);
      startHappy = clamp(carryFromCh1.happy + (scenario.startHappyOffset || 0), 55, 98);
    }

    // 時代詞綴配息加成
    divYield = clamp(divYield + (modifier.divBonus || 0), 0.008, 0.042);

    // 30 格裡依情境鎖定關鍵高潮格 + 其餘洗牌成機會/命運/圓夢/複利格！
    const guaranteed = {};
    if (scenario.id === 'blackswan') {
      guaranteed[1] = 'event';   // 第2年 黑天鵝連擊
      guaranteed[7] = 'event';   // 第8年 失落十年低谷
    } else if (scenario.id === 'hist1997') {
      guaranteed[11] = 'event';  // 第12年 2008 金融海嘯
    } else if (scenario.id === 'bull') {
      guaranteed[3] = 'dream';   // 第4年 大牛市加薪慶祝
    } else if (scenario.id === 'random') {
      guaranteed[4] = 'event';   // 第5年 平行宇宙分岔
    }
    guaranteed[15] = 'bonus';    // 第16年 GK 最後15年解鎖！

    const tileKinds = generateBoardTileKinds(30, 9, guaranteed);
    const eventMap = Lib.buildRunEventMap(2, perspective, scenario.id, tileKinds);

    // 確保第 16 年 (index 15) 拿到「GK 黃金後半場解鎖」事件
    const goldenEv = Lib.POOL.find(e => e.id === 'any_c2_golden_unlock');
    if (goldenEv) eventMap[15] = goldenEv;

    const startTotal = startStock + startCash;
    const initGKRate = 0.045;
    const initAnnualWithdraw = startTotal * initGKRate;
    const fixedAnnualWithdraw = startTotal * 0.04;

    return {
      chapter: 2,
      perspective,
      scenario,
      modifier,
      tileKinds,
      eventMap,
      yearIndex: 0, // 0..30
      startTotal,
      stock: startStock,
      cash: startCash,
      emergencyLock,
      targetBucket: Math.max(startCash, startTotal * 0.11),
      divYield,
      panicAllCash: false,

      // GK 提領追蹤
      initGKRate,
      prevWithdraw: initAnnualWithdraw,
      lastWithdraw: initAnnualWithdraw,
      lastReturn: 0.07,
      cumCPI: 1.0,
      raises: 0,
      cuts: 0,
      bucketSaves: 0,
      luckWins: 0,
      minMonthlyReal: initAnnualWithdraw / 12,
      maxMonthlyReal: initAnnualWithdraw / 12,
      totalRealSpent: 0,

      // 傳統固定 4% 幽靈對照
      fixedWealth: startTotal,
      fixedWithdraw: fixedAnnualWithdraw,
      fixedBankruptYear: null,
      fixedTotalRealSpent: 0,

      // 遊戲狀態
      happy: startHappy,
      failed: false,
      failReason: null,
      finished: false,

      historyOurs: [startTotal],
      historyFixed: [startTotal]
    };
  }

  function advanceCh2Year(state) {
    if (state.finished || state.failed) return null;
    state.yearIndex += 1;
    const idx = state.yearIndex - 1; // 0..29
    const year = 2044 + idx;
    const ageH = 56 + idx;
    const ageW = 58 + idx;

    const mod = state.modifier;
    const basePortRet = state.scenario.returns[idx];
    const cashRate = 0.015 + (mod.cashRateBonus || 0);
    const pureStockRet = (basePortRet - 0.11 * 0.015) / 0.89 + (mod.stockBonus || 0);
    const cpi = state.scenario.cpi[idx];
    const prevCumCPI = state.cumCPI;
    if (state.yearIndex > 1) {
      state.cumCPI *= (1 + cpi);
    }

    const currTotal = state.stock + state.cash;
    const yearsLeft = 30 - state.yearIndex + 1;

    // ---- 1. 計算本年 GK 動態提領金額 ----
    let withdraw = state.prevWithdraw;
    let gkAction = 'normal';

    if (state.yearIndex === 1) {
      withdraw = currTotal * state.initGKRate;
    } else {
      const cappedCpi = Math.min(0.06, Math.max(0, cpi));
      const candidate = state.prevWithdraw * (1 + cappedCpi);
      const candRate = currTotal > 0 ? candidate / currTotal : 1;

      if (state.lastReturn < 0 && candRate > state.initGKRate) {
        withdraw = state.prevWithdraw;
        gkAction = 'freeze';
      } else {
        withdraw = candidate;
      }

      const rateNow = currTotal > 0 ? withdraw / currTotal : 1;
      const upperGuard = state.initGKRate * 1.20;
      const lowerGuard = state.initGKRate * 0.80;

      if (rateNow > upperGuard && yearsLeft > 15) {
        withdraw *= 0.90;
        gkAction = 'cut';
        state.cuts += 1;
      } else if (rateNow < lowerGuard) {
        withdraw *= 1.10;
        gkAction = 'raise';
        state.raises += 1;
      }
    }

    // ---- 2. 執行提領 (配息 + 空頭水桶護盾) ----
    const naturalDiv = state.stock * state.divYield + state.cash * cashRate;
    let usedBucketShield = false;
    let gap = withdraw - naturalDiv;

    if (gap > 0) {
      const usableBucket = Math.max(0, state.cash - state.emergencyLock);
      if (pureStockRet < 0 && usableBucket > 0) {
        const fromBucket = Math.min(usableBucket, gap);
        state.cash -= fromBucket;
        gap -= fromBucket;
        usedBucketShield = true;
        state.bucketSaves += 1;
        if (gap > 0) {
          const fromStock = Math.min(state.stock, gap);
          state.stock -= fromStock;
          gap -= fromStock;
          if (gap > 0) state.cash = Math.max(0, state.cash - gap);
        }
      } else {
        const fromStock = Math.min(state.stock, gap);
        state.stock -= fromStock;
        gap -= fromStock;
        if (gap > 0) state.cash = Math.max(0, state.cash - gap);
      }
    } else {
      state.cash += (-gap);
    }

    // ---- 3. 市場年度報酬 ----
    const effectiveStockRet = state.panicAllCash ? cashRate : pureStockRet;
    const stockPriceGrowth = effectiveStockRet - (state.panicAllCash ? 0 : state.divYield);
    state.stock = Math.max(0, state.stock * (1 + stockPriceGrowth));

    if (!state.panicAllCash && pureStockRet > 0.12 && state.cash < state.targetBucket && state.stock > state.targetBucket * 2) {
      const refill = Math.min(state.targetBucket - state.cash, state.stock * 0.04);
      state.stock -= refill;
      state.cash += refill;
    }

    const newTotal = state.stock + state.cash;
    const realMonthly = (withdraw / state.cumCPI) / 12;
    state.prevWithdraw = withdraw;
    state.lastWithdraw = withdraw;
    state.lastReturn = basePortRet;
    state.totalRealSpent += withdraw / state.cumCPI;
    state.minMonthlyReal = Math.min(state.minMonthlyReal, realMonthly);
    state.maxMonthlyReal = Math.max(state.maxMonthlyReal, realMonthly);

    // 難度＆時代詞綴連動幸福度增減！
    const stress = (state.scenario.happyStress || 1.0) * (mod.happyDrainMult || 1.0);
    if (gkAction === 'raise') state.happy = clamp(state.happy + 5, 0, 100);
    else if (gkAction === 'cut') state.happy = clamp(state.happy - Math.round(4 * stress), 0, 100);
    else if (basePortRet <= -0.15 && !usedBucketShield) state.happy = clamp(state.happy - Math.round(5 * stress), 0, 100);
    else if (usedBucketShield) state.happy = clamp(state.happy + 1, 0, 100);
    else if (basePortRet > 0.10) state.happy = clamp(state.happy + 1, 0, 100);

    // ---- 4. 傳統固定 4% 幽靈對照 ----
    let fixedJustDied = false;
    if (state.fixedWealth > 0) {
      if (state.yearIndex > 1) {
        state.fixedWithdraw *= (1 + cpi);
      }
      const actualFixedW = Math.min(state.fixedWealth, state.fixedWithdraw);
      state.fixedTotalRealSpent += actualFixedW / prevCumCPI;
      state.fixedWealth = (state.fixedWealth - actualFixedW) * (1 + basePortRet);
      if (state.fixedWealth <= 0.1) {
        state.fixedWealth = 0;
        if (!state.fixedBankruptYear) {
          state.fixedBankruptYear = state.yearIndex;
          fixedJustDied = true;
        }
      }
    }

    state.historyOurs.push(Math.max(0, newTotal));
    state.historyFixed.push(Math.max(0, state.fixedWealth));

    // ---- 5. 檢查失敗或通關 ----
    if (newTotal <= 1) {
      state.failed = true;
      state.failReason = 'bankrupt';
    } else if (state.happy <= 0) {
      state.failed = true;
      state.failReason = 'burnout';
    } else if (state.yearIndex >= 30) {
      state.finished = true;
    }

    // ---- 6. 觸發本局洗牌事件 (若傳統固定4%剛好破產，額外給專屬見證卡！) ----
    let event = null;
    if (!state.failed && !state.finished) {
      if (fixedJustDied) {
        event = {
          id: 'ch2_ghost_bankrupt_moment',
          badge: `第 ${state.yearIndex} 年・歷史分水嶺`,
          icon: '👻',
          title: '親眼見證！傳統固定 4% 幽靈正式破產歸零！',
          desc: `同一筆起手退休金，如果當初採用「死板固定 4%」，在第 ${state.yearIndex} 年 (${year}) 就已經花到一毛不剩！而你們靠著「空頭水桶護盾＋GK 動態提領」穩穩活下來，還剩 ${Math.round(newTotal).toLocaleString('zh-TW')} 萬！`,
          choices: [
            {
              title: '開香檳慶祝「打敗 4% 魔咒」！士氣大振！',
              hint: '幸福度 +15 ❤️・見證配置實力',
              effect: { happy: 15 },
              toast: '🥂 太有成就感啦！這就是 V8 配置＋GK 提領的超強威力！',
              toastType: 'good',
              isGamble: false
            }
          ]
        };
      } else if (state.eventMap[idx]) {
        event = Lib.materializeEvent(state.eventMap[idx], {
          perspective: state.perspective,
          modifier: state.modifier,
          expenseScale: state.scenario.expenseScale || 1.0,
          happyStress: state.scenario.happyStress || 1.0
        });
      }
    }

    return {
      year,
      ageH,
      ageW,
      yearIndex: state.yearIndex,
      marketRet: basePortRet,
      cpi,
      withdraw,
      monthlyNominal: withdraw / 12,
      monthlyReal: realMonthly,
      gkAction,
      usedBucketShield,
      fixedJustDied,
      tileKind: state.tileKinds[idx] || null,
      event
    };
  }

  function applyCh2Effect(state, effect) {
    if (!effect) return;
    if (effect.happy) state.happy = clamp(state.happy + effect.happy, 0, 100);
    if (effect.assetFactor) {
      state.stock = Math.max(0, state.stock * effect.assetFactor);
    }
    if (effect.cashBonus) {
      const delta = effect.cashBonus;
      state.cash = Math.max(0, state.cash + delta);
      if (delta < 0 && state.cash === 0) {
        state.stock = Math.max(0, state.stock + delta);
      }
    }
    if (effect.panicAllCash) {
      state.panicAllCash = true;
      state.cash += state.stock;
      state.stock = 0;
    }
    const tot = state.stock + state.cash;
    state.historyOurs[state.historyOurs.length - 1] = Math.max(0, tot);
    if (tot <= 1) {
      state.failed = true;
      state.failReason = 'bankrupt';
    } else if (state.happy <= 0) {
      state.failed = true;
      state.failReason = 'burnout';
    }
  }

  // ---- 統一結算事件選項 (支援一般選項 + 🎲 機率開獎擲骰！) ----
  function resolveChoice(state, choice) {
    let appliedEffect = null;
    let toast = '';
    let toastType = 'info';
    let gambleOutcome = null; // null | 'win' | 'lose'

    if (choice.isGamble && choice.gamble) {
      const roll = Math.random();
      if (roll < choice.gamble.chance) {
        gambleOutcome = 'win';
        state.luckWins = (state.luckWins || 0) + 1;
        appliedEffect = choice.gamble.win;
        toast = '🎲 擲骰大成功！' + (choice.gamble.win.toast || '');
        toastType = 'good';
      } else {
        gambleOutcome = 'lose';
        appliedEffect = choice.gamble.lose;
        toast = '🎲 哎呀翻車啦！' + (choice.gamble.lose.toast || '');
        toastType = choice.gamble.lose.toastType || 'warn';
      }
    } else {
      appliedEffect = choice.effect;
      toast = choice.toast || '';
      toastType = choice.toastType || 'info';
    }

    if (state.chapter === 1) {
      applyCh1Effect(state, appliedEffect);
    } else {
      applyCh2Effect(state, appliedEffect);
    }

    return {
      gambleOutcome,
      appliedEffect,
      toast,
      toastType
    };
  }

  return {
    createCh1State,
    getCh1Summary,
    advanceCh1Year,
    createCh2State,
    advanceCh2Year,
    resolveChoice
  };
})();
