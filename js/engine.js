// ============================================================
// AssetPoly — 財務與遊戲核心模擬引擎 (V8 累積 + GK 動態提領 + 水桶護盾)
// ============================================================
window.GameEngine = (function () {
  const D = window.ASSET_DATA;

  function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
  }

  // ==================== 第一章狀態與模擬 (2026–2043) ====================
  function createCh1State(perspective) {
    const a = Object.assign({}, D.INITIAL_ASSETS);
    if (perspective === 'wife') {
      a.etfVOO = 0; a.etfVT = 0; a.cashH = 0;
    } else if (perspective === 'husband') {
      a.etf0050 = 0; a.etf009826 = 0; a.cashW = 0;
    }

    return {
      chapter: 1,
      perspective,
      stepIndex: 0, // 0..17 (2026..2043)
      assets: a,
      happy: 85,
      discipline: 0,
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
    // 估算 2043 自然配息
    const annualDiv =
      a.etf0050 * D.ASSET_RATES.etf0050.div +
      a.etf009826 * D.ASSET_RATES.etf009826.div +
      a.etfVOO * D.ASSET_RATES.etfVOO.div +
      a.etfVT * D.ASSET_RATES.etfVT.div +
      totalCash * D.ASSET_RATES.cashW.div;
    const gkInitialAnnual = total * 0.045;
    const gap = Math.max(1, gkInitialAnnual - annualDiv);
    const bearYears = usableBucket / gap;

    let rank = 'B';
    if (state.discipline >= 3 && usableBucket >= lock * 0.9 && state.happy >= 70) rank = 'S';
    else if (state.discipline >= 1 && total >= (state.perspective === 'merged' ? 4200 : state.perspective === 'wife' ? 2400 : 1800)) rank = 'A';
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

    // 1. 原資產依 V8 預期報酬複利成長
    for (const key of Object.keys(a)) {
      if (a[key] > 0) {
        a[key] = a[key] * (1 + D.ASSET_RATES[key].ret);
      }
    }

    // 2. 依視角加入當年度 V8 計畫投入金額
    let addedW = 0;
    let addedH = 0;
    let wTarget = row.wAsset;
    let hTarget = row.hAsset;

    // 若玩家在 2038 選擇偷改不築現金牆，則定存投入轉買全球 ETF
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

    // 4. 檢查關鍵年事件
    const event = D.CH1_EVENTS[row.year] || null;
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
      event
    };
  }

  function applyCh1Choice(state, effect) {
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
      const scale = state.perspective === 'merged' ? 1 : 0.6;
      const d = effect.cashDelta * scale;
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
      const scale = state.perspective === 'merged' ? 1 : 0.6;
      const d = effect.equityDelta * scale;
      if (state.perspective === 'wife') {
        a.etf009826 += d;
      } else if (state.perspective === 'husband') {
        a.etfVT += d;
      } else {
        a.etf009826 += d * 0.5;
        a.etfVT += d * 0.5;
      }
    }
    if (effect.skipCashWall) {
      state.skipCashWall = true;
    }
  }

  // ==================== 第二章狀態與 GK 模擬 (2044–2073) ====================
  function createCh2State(scenarioId, perspective, carryFromCh1) {
    const scenario = D.SCENARIOS.find(s => s.id === scenarioId) || D.SCENARIOS[1];
    const preset = D.CH2_DEFAULTS[perspective] || D.CH2_DEFAULTS.merged;

    let startStock = preset.stock;
    let startCash = preset.cash;
    let emergencyLock = preset.emergencyLock;
    let divYield = preset.divYieldOnStock;
    let startHappy = 88;

    if (carryFromCh1 && carryFromCh1.perspective === perspective) {
      const s = getCh1Summary(carryFromCh1);
      startStock = Math.max(100, s.totalStock);
      startCash = Math.max(0, s.totalCash);
      emergencyLock = s.emergencyLock;
      divYield = clamp(s.divYieldOnStock, 0.008, 0.035);
      startHappy = clamp(carryFromCh1.happy, 55, 98);
    }

    const startTotal = startStock + startCash;
    const initGKRate = 0.045;
    const initAnnualWithdraw = startTotal * initGKRate;
    const fixedAnnualWithdraw = startTotal * 0.04;

    return {
      chapter: 2,
      perspective,
      scenario,
      yearIndex: 0, // 0 = 開局 2044前, 1..30 = 第1~30年 (2044..2073)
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
      minMonthlyReal: initAnnualWithdraw / 12,
      maxMonthlyReal: initAnnualWithdraw / 12,
      totalRealSpent: 0,

      // 傳統固定 4% 幽靈對照
      fixedWealth: startTotal,
      fixedWithdraw: fixedAnnualWithdraw,
      fixedBankruptYear: null, // 第幾年破產 (1..30)
      fixedTotalRealSpent: 0,

      // 遊戲狀態
      happy: startHappy,
      failed: false,
      failReason: null, // 'bankrupt' | 'burnout'
      finished: false,

      // 圖表歷史曲線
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

    // 還原純股票報酬 (基準 89% 股 + 11% 定存1.5%)
    const basePortRet = state.scenario.returns[idx];
    const pureStockRet = (basePortRet - 0.11 * 0.015) / 0.89;
    const cpi = state.scenario.cpi[idx];
    const prevCumCPI = state.cumCPI;
    if (state.yearIndex > 1) {
      state.cumCPI *= (1 + cpi);
    }

    const currTotal = state.stock + state.cash;
    const yearsLeft = 30 - state.yearIndex + 1;

    // ---- 1. 計算本年 GK 動態提領金額 (真實 GK 規則) ----
    let withdraw = state.prevWithdraw;
    let gkAction = 'normal'; // 'normal' | 'freeze' | 'cut' | 'raise'

    if (state.yearIndex === 1) {
      withdraw = currTotal * state.initGKRate;
    } else {
      const cappedCpi = Math.min(0.06, Math.max(0, cpi));
      const candidate = state.prevWithdraw * (1 + cappedCpi);
      const candRate = currTotal > 0 ? candidate / currTotal : 1;

      // 通膨規則：若去年負報酬且候選提領率 > 初始 4.5%，則凍結通膨加薪
      if (state.lastReturn < 0 && candRate > state.initGKRate) {
        withdraw = state.prevWithdraw;
        gkAction = 'freeze';
      } else {
        withdraw = candidate;
      }

      const rateNow = currTotal > 0 ? withdraw / currTotal : 1;
      const upperGuard = state.initGKRate * 1.20; // 5.40%
      const lowerGuard = state.initGKRate * 0.80; // 3.60%

      // 保本護欄 (最後 15 年關閉，即第 16~30 年不強制減薪)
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

    // ---- 2. 執行提領 (優先配息 + 空頭水桶護盾，避免股災賣股！) ----
    const naturalDiv = state.stock * state.divYield + state.cash * 0.015;
    let usedBucketShield = false;
    let gap = withdraw - naturalDiv;

    if (gap > 0) {
      const usableBucket = Math.max(0, state.cash - state.emergencyLock);
      if (pureStockRet < 0 && usableBucket > 0) {
        // 空頭年！優先喝空頭水桶，保護股票張數！
        const fromBucket = Math.min(usableBucket, gap);
        state.cash -= fromBucket;
        gap -= fromBucket;
        usedBucketShield = true;
        state.bucketSaves += 1;
        if (gap > 0) {
          // 水桶喝完才動用部分股票或緊急金
          const fromStock = Math.min(state.stock, gap);
          state.stock -= fromStock;
          gap -= fromStock;
          if (gap > 0) {
            state.cash = Math.max(0, state.cash - gap);
          }
        }
      } else {
        // 平常／牛市年：從股票提領，並適度幫水桶補水
        const fromStock = Math.min(state.stock, gap);
        state.stock -= fromStock;
        gap -= fromStock;
        if (gap > 0) {
          state.cash = Math.max(0, state.cash - gap);
        }
      }
    } else {
      // 配息大於提領，多餘現金存回水桶
      state.cash += (-gap);
    }

    // ---- 3. 市場年度報酬作用 ----
    const effectiveStockRet = state.panicAllCash ? 0.015 : pureStockRet;
    const stockPriceGrowth = effectiveStockRet - (state.panicAllCash ? 0 : state.divYield);
    state.stock = Math.max(0, state.stock * (1 + stockPriceGrowth));
    // 牛市獲利了結一小部分幫空頭水桶補滿防禦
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

    // 幸福度微調
    if (gkAction === 'raise') state.happy = clamp(state.happy + 5, 0, 100);
    else if (gkAction === 'cut') state.happy = clamp(state.happy - 4, 0, 100);
    else if (usedBucketShield) state.happy = clamp(state.happy + 1, 0, 100);
    else if (basePortRet > 0.10) state.happy = clamp(state.happy + 1, 0, 100);

    // ---- 4. 同步演算「傳統固定 4% 幽靈對照」----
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

    // ---- 5. 檢查失敗或通關條件 ----
    if (newTotal <= 1) {
      state.failed = true;
      state.failReason = 'bankrupt';
    } else if (state.happy <= 0) {
      state.failed = true;
      state.failReason = 'burnout';
    } else if (state.yearIndex >= 30) {
      state.finished = true;
    }

    const event = (!state.failed && !state.finished)
      ? D.getCh2Event(state.scenario.id, state.yearIndex)
      : null;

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
      event
    };
  }

  function applyCh2Choice(state, effect) {
    if (!effect) return;
    if (effect.happy) state.happy = clamp(state.happy + effect.happy, 0, 100);
    if (effect.assetFactor) {
      state.stock *= effect.assetFactor;
    }
    if (effect.cashBonus) {
      const scale = state.perspective === 'merged' ? 1 : 0.6;
      const delta = effect.cashBonus * scale;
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
    // 更新最新曲線點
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

  return {
    createCh1State,
    getCh1Summary,
    advanceCh1Year,
    applyCh1Choice,
    createCh2State,
    advanceCh2Year,
    applyCh2Choice
  };
})();
