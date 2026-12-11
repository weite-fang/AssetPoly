// ============================================================
// AssetPoly — 主遊戲控制器 (UI、鍵盤/觸控互動、章節流程)
// ============================================================
(function () {
  const D = window.ASSET_DATA;
  const Engine = window.GameEngine;
  const Board = window.BoardRenderer;
  const SFX = window.SoundFX;

  // DOM 參照
  const el = {
    startScreen: document.getElementById('start-screen'),
    gameScreen: document.getElementById('game-screen'),
    coverMascotCanvas: document.getElementById('cover-mascot-canvas'),
    boardCanvas: document.getElementById('board-canvas'),

    btnStartGame: document.getElementById('btn-start-game'),
    btnJumpCh2: document.getElementById('btn-jump-ch2'),
    btnRoll: document.getElementById('btn-roll'),
    btnSpeed: document.getElementById('btn-speed'),
    btnAuto: document.getElementById('btn-auto'),
    btnMute: document.getElementById('btn-mute'),
    btnHome: document.getElementById('btn-home'),

    hudChapterBadge: document.getElementById('hud-chapter-badge'),
    hudYearAge: document.getElementById('hud-year-age'),
    statWealthLabel: document.getElementById('stat-wealth-label'),
    statWealthVal: document.getElementById('stat-wealth-val'),
    statWealthSub: document.getElementById('stat-wealth-sub'),
    statShieldLabel: document.getElementById('stat-shield-label'),
    statShieldVal: document.getElementById('stat-shield-val'),
    statShieldSub: document.getElementById('stat-shield-sub'),
    statHappyVal: document.getElementById('stat-happy-val'),
    statHappyBar: document.getElementById('stat-happy-bar'),

    ghostBar: document.getElementById('ghost-compare-bar'),
    ghostOursMonthly: document.getElementById('ghost-ours-monthly'),
    ghostOursStatus: document.getElementById('ghost-ours-status'),
    ghostFixedWealth: document.getElementById('ghost-fixed-wealth'),
    ghostFixedStatus: document.getElementById('ghost-fixed-status'),

    portfolioStrip: document.getElementById('portfolio-strip'),
    sideWifeCard: document.getElementById('side-wife-card'),
    sideHusbandCard: document.getElementById('side-husband-card'),
    wifeTotalVal: document.getElementById('wife-total-val'),
    husbandTotalVal: document.getElementById('husband-total-val'),
    wifeChips: document.getElementById('wife-chips'),
    husbandChips: document.getElementById('husband-chips'),

    storyTicker: document.getElementById('story-ticker'),
    toastLayer: document.getElementById('toast-layer'),

    // Modals
    eventModal: document.getElementById('event-modal'),
    eventBadge: document.getElementById('event-badge'),
    eventIcon: document.getElementById('event-icon'),
    eventTitle: document.getElementById('event-title'),
    eventDesc: document.getElementById('event-desc'),
    eventChoices: document.getElementById('event-choices'),

    ch1SummaryModal: document.getElementById('ch1-summary-modal'),
    ch1Rank: document.getElementById('ch1-rank'),
    ch1Title: document.getElementById('ch1-title'),
    ch1Subtitle: document.getElementById('ch1-subtitle'),
    ch1StatsGrid: document.getElementById('ch1-stats-grid'),
    ch1Medals: document.getElementById('ch1-medals'),
    btnGotoCh2: document.getElementById('btn-goto-ch2'),
    btnReplayCh1: document.getElementById('btn-replay-ch1'),

    scenarioModal: document.getElementById('scenario-modal'),
    scenarioCapitalNote: document.getElementById('scenario-capital-note'),
    scenarioPerspectivePills: document.getElementById('scenario-perspective-pills'),
    scenarioList: document.getElementById('scenario-list'),
    btnScenarioBack: document.getElementById('btn-scenario-back'),

    endingModal: document.getElementById('ending-modal'),
    endingRibbon: document.getElementById('ending-ribbon'),
    endingTitle: document.getElementById('ending-title'),
    endingDesc: document.getElementById('ending-desc'),
    endingChartCanvas: document.getElementById('ending-chart-canvas'),
    endingStatsGrid: document.getElementById('ending-stats-grid'),
    endingInsight: document.getElementById('ending-insight'),
    btnTryOtherScenario: document.getElementById('btn-try-other-scenario'),
    btnRestartAll: document.getElementById('btn-restart-all')
  };

  // 全域狀態
  let selectedPerspective = 'merged';
  let state = null;
  let lastCompletedCh1 = null;
  let lastCh2Step = null;
  let isBusy = false;
  let speedMult = 1;
  let autoMode = false;
  let autoTimer = null;
  let activeEvent = null;
  let focusedChoiceIdx = 0;

  // ---- 工具函式 ----
  function fmtWan(val) {
    if (val >= 10000) {
      return (val / 10000).toFixed(2) + ' 億';
    }
    if (val >= 1000) {
      return Math.round(val).toLocaleString('zh-TW') + ' 萬';
    }
    return val.toFixed(1) + ' 萬';
  }

  function showToast(msg, type = 'info') {
    const div = document.createElement('div');
    div.className = `toast-bubble ${type}`;
    div.textContent = msg;
    el.toastLayer.innerHTML = '';
    el.toastLayer.appendChild(div);
    setTimeout(() => {
      if (div.parentElement === el.toastLayer) {
        div.style.opacity = '0';
        div.style.transition = 'opacity 0.3s ease';
        setTimeout(() => div.remove(), 300);
      }
    }, 3200);
  }

  function stopAuto() {
    autoMode = false;
    el.btnAuto.classList.remove('active');
    el.btnAuto.textContent = '▶️自動';
    if (autoTimer) {
      clearTimeout(autoTimer);
      autoTimer = null;
    }
  }

  function scheduleAutoNext() {
    if (!autoMode || activeEvent || !state || state.finished || state.failed) return;
    if (autoTimer) clearTimeout(autoTimer);
    const delay = speedMult === 2 ? 360 : 720;
    autoTimer = setTimeout(() => {
      if (autoMode && !isBusy && !activeEvent) {
        handleStepForward();
      }
    }, delay);
  }

  function hideAllModals() {
    el.eventModal.classList.add('hidden');
    el.ch1SummaryModal.classList.add('hidden');
    el.scenarioModal.classList.add('hidden');
    el.endingModal.classList.add('hidden');
    activeEvent = null;
  }

  // ==================== 啟動第一章 ====================
  function startChapter1(perspective) {
    SFX.init();
    SFX.setMode('ch1');
    SFX.click();
    stopAuto();
    hideAllModals();

    selectedPerspective = perspective;
    state = Engine.createCh1State(perspective);
    el.startScreen.classList.remove('active');
    el.gameScreen.classList.add('active');
    Board.stopCoverMascot();

    // 建立第一章 18 格棋盤
    const tileSpecs = D.CH1_SCHEDULE.map(r => ({
      year: r.year,
      tag: r.tag,
      icon: r.icon,
      special: r.special || null
    }));

    Board.init(el.boardCanvas);
    Board.setBoard(1, tileSpecs, perspective, 0);
    Board.setSpeed(speedMult);

    el.hudChapterBadge.textContent = '第一章・築夢累積 (2026–2043)';
    el.hudChapterBadge.classList.remove('ch2');
    el.ghostBar.classList.add('hidden');
    el.btnRoll.textContent = '🎲 擲骰前進下一年 (2027)';
    el.btnRoll.disabled = false;
    el.storyTicker.textContent = D.CH1_SCHEDULE[0].story;

    renderCh1HUD();
    setTimeout(() => Board.resize(), 40);
  }

  function renderCh1HUD() {
    const row = D.CH1_SCHEDULE[state.stepIndex];
    const sum = Engine.getCh1Summary(state);
    const a = state.assets;

    const ageStr =
      state.perspective === 'wife' ? `老婆 ${row.ageW} 歲` :
      state.perspective === 'husband' ? `老公 ${row.ageH} 歲` :
      `老公${row.ageH}・老婆${row.ageW}`;
    el.hudYearAge.textContent = `${row.year}｜${ageStr}`;

    const target = state.perspective === 'merged' ? '4,893 萬' : (state.perspective === 'wife' ? '2,806 萬' : '2,086 萬');
    el.statWealthLabel.textContent = state.perspective === 'merged' ? '夫妻總資產' : (state.perspective === 'wife' ? '老婆總資產' : '老公總資產');
    el.statWealthVal.textContent = fmtWan(sum.total);
    el.statWealthSub.textContent = `2043 目標 ${target}`;

    el.statShieldLabel.textContent = '台幣定存牆';
    el.statShieldVal.textContent = fmtWan(sum.totalCash);
    el.statShieldSub.textContent = sum.usableBucket > 0
      ? `🛡️ 可擋 ${sum.bearYears.toFixed(1)} 年空頭`
      : `緊急金目標 ${sum.emergencyLock} 萬`;

    el.statHappyVal.textContent = `❤️ ${Math.round(state.happy)}`;
    el.statHappyBar.style.width = `${Math.round(state.happy)}%`;

    // 夫妻帳戶分欄
    const showW = state.perspective === 'merged' || state.perspective === 'wife';
    const showH = state.perspective === 'merged' || state.perspective === 'husband';
    el.sideWifeCard.classList.toggle('hidden', !showW);
    el.sideHusbandCard.classList.toggle('hidden', !showH);
    el.portfolioStrip.classList.toggle('single', !(showW && showH));

    if (showW) {
      el.sideWifeCard.querySelector('.side-header span').textContent = '👩 老婆台股戶';
      el.wifeTotalVal.textContent = fmtWan(sum.wifeTotal);
      el.wifeChips.innerHTML = [
        `<span class="asset-chip etf-tw">0050 ${fmtWan(a.etf0050)}</span>`,
        `<span class="asset-chip etf-global-tw">009826 ${fmtWan(a.etf009826)}</span>`,
        `<span class="asset-chip cash">定存 ${fmtWan(a.cashW)}</span>`
      ].join('');
    }
    if (showH) {
      el.sideHusbandCard.querySelector('.side-header span').textContent = '👨 老公美股戶';
      el.husbandTotalVal.textContent = fmtWan(sum.husbandTotal);
      el.husbandChips.innerHTML = [
        `<span class="asset-chip etf-us">VOO ${fmtWan(a.etfVOO)}</span>`,
        `<span class="asset-chip etf-vt">VT ${fmtWan(a.etfVT)}</span>`,
        `<span class="asset-chip cash">定存 ${fmtWan(a.cashH)}</span>`
      ].join('');
    }

    if (!state.finished) {
      const nextYr = D.CH1_SCHEDULE[state.stepIndex + 1].year;
      el.btnRoll.textContent = `🎲 擲骰前進 ${nextYr} 年`;
    } else {
      el.btnRoll.textContent = '🏆 查看 2043 封庫成果';
    }
  }

  // ==================== 啟動第二章 ====================
  function openScenarioModal(fromCh1) {
    SFX.init();
    SFX.click();
    stopAuto();
    hideAllModals();

    if (!fromCh1) {
      el.startScreen.classList.remove('active');
      el.gameScreen.classList.add('active');
      Board.stopCoverMascot();
    }

    // 同步視角切換按鈕狀態
    const pills = el.scenarioPerspectivePills.querySelectorAll('.mini-pill');
    pills.forEach(p => {
      p.classList.toggle('active', p.dataset.perspective === selectedPerspective);
    });

    refreshScenarioCapitalNote();
    renderScenarioCards();
    el.scenarioModal.classList.remove('hidden');
  }

  function refreshScenarioCapitalNote() {
    const useCarry = lastCompletedCh1 && lastCompletedCh1.perspective === selectedPerspective;
    if (useCarry) {
      const s = Engine.getCh1Summary(lastCompletedCh1);
      el.scenarioCapitalNote.textContent =
        `🎉 繼承第一章成果：退休金 ${fmtWan(s.total)}（空頭可用水桶 ${fmtWan(s.usableBucket)}・可擋 ${s.bearYears.toFixed(1)} 年）`;
    } else {
      const d = D.CH2_DEFAULTS[selectedPerspective];
      const usable = Math.max(0, d.cash - d.emergencyLock);
      el.scenarioCapitalNote.textContent =
        `📊 使用 V8 預設起手 (${d.label})：退休金 ${fmtWan(d.total)}（空頭可用水桶 ${fmtWan(usable)}）`;
    }
  }

  function renderScenarioCards() {
    el.scenarioList.innerHTML = D.SCENARIOS.map(sc => `
      <button type="button" class="scenario-item" data-scenario="${sc.id}">
        <div class="scenario-top">
          <span class="scenario-name">${sc.name}</span>
          <span class="scenario-stars">${sc.stars}</span>
        </div>
        <div class="scenario-desc">${sc.desc}</div>
      </button>
    `).join('');

    el.scenarioList.querySelectorAll('.scenario-item').forEach(btn => {
      btn.addEventListener('click', () => {
        startChapter2(btn.dataset.scenario, selectedPerspective);
      });
    });
  }

  function startChapter2(scenarioId, perspective) {
    SFX.init();
    SFX.setMode('ch2');
    SFX.milestone();
    stopAuto();
    hideAllModals();

    selectedPerspective = perspective;
    const carry = (lastCompletedCh1 && lastCompletedCh1.perspective === perspective) ? lastCompletedCh1 : null;
    state = Engine.createCh2State(scenarioId, perspective, carry);
    lastCh2Step = null;

    el.startScreen.classList.remove('active');
    el.gameScreen.classList.add('active');

    // 建立第二章 30 格棋盤 (2044–2073)
    const tileSpecs = Array.from({ length: 30 }, (_, i) => {
      const yr = 2044 + i;
      const ev = D.getCh2Event(scenarioId, i + 1);
      return {
        year: yr,
        tag: i === 0 ? '退休啟航' : (i === 29 ? '30年圓滿' : (ev ? '關鍵事件' : `第${i + 1}年`)),
        icon: i === 0 ? '🏖️' : (i === 29 ? '🏆' : (ev ? ev.icon : '☀️')),
        special: i === 0 ? 'start' : (i === 29 ? 'finish' : (ev ? 'event' : null)),
        mood: null
      };
    });

    Board.init(el.boardCanvas);
    Board.setBoard(2, tileSpecs, perspective, 0);
    Board.setSpeed(speedMult);

    el.hudChapterBadge.textContent = `第二章・${state.scenario.name}`;
    el.hudChapterBadge.classList.add('ch2');
    el.ghostBar.classList.remove('hidden');
    el.btnRoll.disabled = false;
    el.storyTicker.textContent = `🏖️ 退休生活開始！${state.scenario.name} (${state.scenario.stars})，目標：安穩度過 30 年！`;

    renderCh2HUD(null);
    setTimeout(() => Board.resize(), 40);
  }

  function renderCh2HUD(stepResult) {
    const idx = Math.max(0, state.yearIndex - 1);
    const yr = state.yearIndex === 0 ? 2044 : (2044 + idx);
    const ageH = state.yearIndex === 0 ? 56 : (56 + idx);
    const ageW = state.yearIndex === 0 ? 58 : (58 + idx);
    const total = state.stock + state.cash;
    const usableBucket = Math.max(0, state.cash - state.emergencyLock);

    const ageStr =
      state.perspective === 'wife' ? `老婆 ${ageW} 歲` :
      state.perspective === 'husband' ? `老公 ${ageH} 歲` :
      `老公${ageH}・老婆${ageW}`;
    el.hudYearAge.textContent = `${yr} (第${Math.max(1, state.yearIndex)}/30年)｜${ageStr}`;

    el.statWealthLabel.textContent = '目前退休金';
    el.statWealthVal.textContent = fmtWan(total);
    el.statWealthSub.textContent = stepResult
      ? `市場 ${stepResult.marketRet >= 0 ? '+' : ''}${(stepResult.marketRet * 100).toFixed(1)}%`
      : `起手 ${fmtWan(state.startTotal)}`;

    el.statShieldLabel.textContent = '空頭可用水桶';
    el.statShieldVal.textContent = fmtWan(usableBucket);
    el.statShieldSub.textContent = `已擋災 ${state.bucketSaves} 次｜定存 ${fmtWan(state.cash)}`;

    el.statHappyVal.textContent = `❤️ ${Math.round(state.happy)}`;
    el.statHappyBar.style.width = `${Math.round(state.happy)}%`;

    // 幽靈對照條
    const monthly = stepResult ? stepResult.monthlyReal : (state.lastWithdraw / 12);
    el.ghostOursMonthly.textContent = `實質月領 ${monthly.toFixed(1)} 萬`;
    if (!stepResult) {
      el.ghostOursStatus.textContent = 'GK 4.5% 啟動';
      el.ghostOursStatus.className = 'ghost-badge';
    } else if (stepResult.gkAction === 'raise') {
      el.ghostOursStatus.textContent = '🎉 繁榮加薪 +10%';
      el.ghostOursStatus.className = 'ghost-badge raise';
    } else if (stepResult.gkAction === 'cut') {
      el.ghostOursStatus.textContent = '🛡️ 防禦微調 -10%';
      el.ghostOursStatus.className = 'ghost-badge warn';
    } else if (stepResult.usedBucketShield) {
      el.ghostOursStatus.textContent = '🛡️ 水桶護盾免賣股';
      el.ghostOursStatus.className = 'ghost-badge';
    } else {
      el.ghostOursStatus.textContent = `加${state.raises} / 減${state.cuts}`;
      el.ghostOursStatus.className = 'ghost-badge';
    }

    if (state.fixedBankruptYear) {
      el.ghostFixedWealth.textContent = '0 萬';
      el.ghostFixedStatus.textContent = `💀 第${state.fixedBankruptYear}年已破產`;
      el.ghostFixedStatus.className = 'ghost-badge danger';
    } else {
      el.ghostFixedWealth.textContent = `剩 ${fmtWan(state.fixedWealth)}`;
      el.ghostFixedStatus.textContent = state.fixedWealth < state.startTotal * 0.35 ? '⚠️ 瀕臨危險' : '對照運行中';
      el.ghostFixedStatus.className = state.fixedWealth < state.startTotal * 0.35 ? 'ghost-badge warn' : 'ghost-badge';
    }

    // 下方資產條改成 股票部位 vs 定存水桶防線
    el.portfolioStrip.classList.remove('single');
    el.sideWifeCard.classList.remove('hidden');
    el.sideHusbandCard.classList.remove('hidden');
    const stockPct = total > 0 ? Math.round((state.stock / total) * 100) : 0;
    const cashPct = 100 - stockPct;

    el.wifeTotalVal.textContent = `${fmtWan(state.stock)} (${stockPct}%)`;
    el.sideWifeCard.querySelector('.side-header span').textContent = '📈 全球成長股部位';
    el.wifeChips.innerHTML = `
      <span class="asset-chip etf-tw">預估年息 ${fmtWan(state.stock * state.divYield)}</span>
      <span class="asset-chip etf-global-tw">${state.panicAllCash ? '⚠️ 已清倉轉定存' : '全球分散複利中'}</span>
    `;

    el.husbandTotalVal.textContent = `${fmtWan(state.cash)} (${cashPct}%)`;
    el.sideHusbandCard.querySelector('.side-header span').textContent = '🛡️ 台幣定存防護牆';
    el.husbandChips.innerHTML = `
      <span class="asset-chip cash">鎖死緊急金 ${fmtWan(state.emergencyLock)}</span>
      <span class="asset-chip etf-us">可用水桶 ${fmtWan(usableBucket)}</span>
    `;

    if (!state.finished && !state.failed) {
      const nextYr = 2044 + state.yearIndex;
      el.btnRoll.textContent = `🎲 前進退休第 ${state.yearIndex + 1} 年 (${nextYr})`;
    } else {
      el.btnRoll.textContent = '🏆 查看 30 年結算報告';
    }
  }

  // ==================== 推進核心邏輯 ====================
  function handleStepForward() {
    if (!state || isBusy || activeEvent) return;

    if (state.chapter === 1) {
      if (state.finished) {
        showCh1Summary();
        return;
      }
      stepCh1();
    } else {
      if (state.finished || state.failed) {
        showCh2Ending();
        return;
      }
      stepCh2();
    }
  }

  function stepCh1() {
    isBusy = true;
    SFX.diceRoll();
    const res = Engine.advanceCh1Year(state);
    if (!res) { isBusy = false; return; }

    setTimeout(() => SFX.hop(), 120);
    const isBig = Boolean(res.newMedal || res.event);
    Board.movePawnTo(state.stepIndex, { cheer: isBig });

    const addedTotal = res.addedW + res.addedH;
    if (addedTotal > 0) {
      Board.spawnBurst(res.newMedal ? 'confetti' : 'coin', state.stepIndex, res.newMedal ? 22 : 12);
      Board.spawnFloater(`+${addedTotal}萬 投入`, '#2D8A56', state.stepIndex);
    }
    if (res.newMedal) {
      setTimeout(() => SFX.milestone(), 220);
      showToast(`🏅 解鎖勳章：${res.newMedal}！`, 'good');
    } else {
      setTimeout(() => SFX.coin(), 220);
    }

    el.storyTicker.textContent = `${res.row.year}【${res.row.tag}】${res.row.story}`;
    renderCh1HUD();

    const waitMs = speedMult === 2 ? 280 : 520;
    setTimeout(() => {
      isBusy = false;
      if (res.event) {
        openEventModal(res.event, 'ch1');
      } else if (state.finished) {
        stopAuto();
        setTimeout(() => showCh1Summary(), 450);
      } else {
        scheduleAutoNext();
      }
    }, waitMs);
  }

  function stepCh2() {
    isBusy = true;
    SFX.diceRoll();
    const res = Engine.advanceCh2Year(state);
    if (!res) { isBusy = false; return; }
    lastCh2Step = res;

    const tileIdx = res.yearIndex - 1;
    setTimeout(() => SFX.hop(), 120);

    // 依當年市場漲跌幫格子上色與特效
    let mood = null;
    if (res.gkAction === 'raise') {
      mood = 'raise';
      Board.updateTile(tileIdx, { mood, icon: '🎉', tag: 'GK加薪!' });
      Board.movePawnTo(tileIdx, { cheer: true });
      Board.spawnBurst('confetti', tileIdx, 24);
      Board.spawnFloater(`🎉 GK 加薪 +10%!`, '#6741B8', tileIdx);
      setTimeout(() => SFX.raise(), 220);
      showToast(`🥂 ${res.year} 大豐收！觸發 GK 繁榮護欄，月領加薪至 ${res.monthlyReal.toFixed(1)} 萬！`, 'good');
    } else if (res.marketRet <= -0.10) {
      mood = res.usedBucketShield ? 'shield' : 'crash';
      Board.updateTile(tileIdx, { mood, icon: res.usedBucketShield ? '🛡️' : '⛈️', tag: `${(res.marketRet * 100).toFixed(0)}%` });
      Board.movePawnTo(tileIdx, { shield: res.usedBucketShield });
      Board.spawnBurst(res.usedBucketShield ? 'shield' : 'warn', tileIdx, 18);
      if (res.usedBucketShield) {
        Board.spawnFloater(`🛡️ 水桶擋災!`, '#1D74A8', tileIdx);
        setTimeout(() => SFX.shield(), 220);
      } else {
        Board.spawnFloater(`⛈️ ${(res.marketRet * 100).toFixed(0)}%`, '#C93434', tileIdx);
        setTimeout(() => SFX.warning(), 220);
      }
    } else if (res.gkAction === 'cut') {
      mood = 'crash';
      Board.updateTile(tileIdx, { mood, icon: '☂️', tag: '防禦-10%' });
      Board.movePawnTo(tileIdx, { shield: true });
      Board.spawnFloater(`☂️ GK 防禦 -10%`, '#B85B00', tileIdx);
      setTimeout(() => SFX.warning(), 220);
    } else {
      Board.updateTile(tileIdx, {
        mood: res.marketRet < 0 ? 'shield' : null,
        tag: `${res.marketRet >= 0 ? '+' : ''}${(res.marketRet * 100).toFixed(0)}%`
      });
      Board.movePawnTo(tileIdx, { shield: res.usedBucketShield });
      Board.spawnBurst('coin', tileIdx, 10);
      Board.spawnFloater(`+${res.monthlyReal.toFixed(1)}萬/月`, '#2E8B57', tileIdx);
      setTimeout(() => SFX.coin(), 220);
    }

    if (res.fixedJustDied) {
      showToast(`👻 震撼！傳統固定 4% 幽靈在第 ${res.yearIndex} 年 (${res.year}) 正式破產歸零！`, 'warn');
    }

    const retTxt = `${res.marketRet >= 0 ? '+' : ''}${(res.marketRet * 100).toFixed(1)}%`;
    const shieldTxt = res.usedBucketShield ? '・🛡️空頭水桶啟動免賣股！' : '';
    el.storyTicker.textContent = `${res.year} (第${res.yearIndex}年)｜市場 ${retTxt}・實質月領 ${res.monthlyReal.toFixed(1)} 萬${shieldTxt}`;

    renderCh2HUD(res);

    const waitMs = speedMult === 2 ? 260 : 480;
    setTimeout(() => {
      isBusy = false;
      if (state.failed || state.finished) {
        stopAuto();
        setTimeout(() => showCh2Ending(), 450);
      } else if (res.event) {
        openEventModal(res.event, 'ch2');
      } else {
        scheduleAutoNext();
      }
    }, waitMs);
  }

  // ==================== 互動事件抉擇卡 ====================
  function openEventModal(ev, mode) {
    activeEvent = { ev, mode };
    focusedChoiceIdx = 0;

    el.eventBadge.textContent = ev.badge;
    el.eventIcon.textContent = ev.icon;
    el.eventTitle.textContent = ev.title;
    el.eventDesc.textContent = ev.desc;

    el.eventChoices.innerHTML = ev.choices.map((ch, idx) => `
      <button type="button" class="choice-btn ${idx === 0 ? 'focused' : ''}" data-idx="${idx}">
        <span class="choice-key">${idx + 1}</span>
        <span class="choice-body">
          <div class="choice-title">${ch.title}</div>
          <div class="choice-hint">${ch.hint}</div>
        </span>
      </button>
    `).join('');

    el.eventChoices.querySelectorAll('.choice-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        chooseEventOption(Number(btn.dataset.idx));
      });
    });

    el.eventModal.classList.remove('hidden');
  }

  function updateChoiceFocus() {
    const btns = el.eventChoices.querySelectorAll('.choice-btn');
    btns.forEach((b, i) => b.classList.toggle('focused', i === focusedChoiceIdx));
  }

  function chooseEventOption(idx) {
    if (!activeEvent) return;
    const { ev, mode } = activeEvent;
    const ch = ev.choices[idx];
    if (!ch) return;

    SFX.click();
    if (mode === 'ch1') {
      Engine.applyCh1Choice(state, ch.effect);
      renderCh1HUD();
    } else {
      Engine.applyCh2Choice(state, ch.effect);
      renderCh2HUD(lastCh2Step);
    }

    if (ch.toast) {
      showToast(ch.toast, ch.toastType || 'info');
      el.storyTicker.textContent = ch.toast;
    }
    if (ch.toastType === 'good') {
      SFX.coin();
      Board.spawnBurst('confetti', state.chapter === 1 ? state.stepIndex : Math.max(0, state.yearIndex - 1), 16);
    } else if (ch.toastType === 'warn') {
      SFX.warning();
    }

    el.eventModal.classList.add('hidden');
    activeEvent = null;

    if (state.chapter === 1 && state.finished) {
      stopAuto();
      setTimeout(() => showCh1Summary(), 450);
    } else if (state.chapter === 2 && (state.failed || state.finished)) {
      stopAuto();
      setTimeout(() => showCh2Ending(), 450);
    } else {
      scheduleAutoNext();
    }
  }

  // ==================== 第一章通關總結 ====================
  function showCh1Summary() {
    SFX.victory();
    lastCompletedCh1 = JSON.parse(JSON.stringify(state));
    const sum = Engine.getCh1Summary(state);

    el.ch1Rank.textContent = sum.rank;
    el.ch1Title.textContent =
      sum.rank === 'S' ? '收庫圓滿！滿分築夢傳奇 🏆' :
      sum.rank === 'A' ? '穩健達標！安心退休準備好了 🎉' :
      '順利抵達 2043！帶著經驗進入退休試煉 💪';

    el.ch1Subtitle.textContent =
      `18 年間透過 V8 全球分散紀律，你們從起點滾出了 ${fmtWan(sum.total)}，並築起可擋 ${sum.bearYears.toFixed(1)} 年空頭的現金水桶！`;

    el.ch1StatsGrid.innerHTML = `
      <div class="summary-box">
        <div class="summary-box-label">2043 期末總資產</div>
        <div class="summary-box-val">${fmtWan(sum.total)}</div>
      </div>
      <div class="summary-box">
        <div class="summary-box-label">空頭可用水桶</div>
        <div class="summary-box-val">${fmtWan(sum.usableBucket)}</div>
      </div>
      <div class="summary-box">
        <div class="summary-box-label">預估年領自然息</div>
        <div class="summary-box-val">${fmtWan(sum.annualDiv)} / 年</div>
      </div>
      <div class="summary-box">
        <div class="summary-box-label">退休起手幸福度</div>
        <div class="summary-box-val">❤️ ${Math.round(state.happy)} 分</div>
      </div>
    `;

    el.ch1Medals.innerHTML = state.medals.length > 0
      ? state.medals.map(m => `<span class="medal-tag">${m}</span>`).join('')
      : '<span class="medal-tag">🌱 18 年完賽紀念</span>';

    el.ch1SummaryModal.classList.remove('hidden');
  }

  // ==================== 第二章結算 / 失敗畫面 ====================
  function showCh2Ending() {
    const total = state.stock + state.cash;
    const isWin = !state.failed;

    if (isWin) {
      SFX.victory();
      el.endingRibbon.textContent = `🏆 ${state.scenario.name}・30 年退休大冒險圓滿通關！`;
      el.endingRibbon.classList.remove('fail');
      if (state.scenario.id === 'blackswan') {
        el.endingTitle.textContent = '黑天鵝不敗守護神 🛡️';
      } else if (state.scenario.id === 'bull') {
        el.endingTitle.textContent = '環遊世界享樂退休大師 ✈️';
      } else if (state.scenario.id === 'hist1997') {
        el.endingTitle.textContent = '穿越海嘯的從容生活家 🌊';
      } else {
        el.endingTitle.textContent = '穩穩幸福 30 年模範夫妻 🏡';
      }
      el.endingDesc.textContent =
        `恭喜陪著彼此安穩走到 2073 年（老公 85 歲・老婆 87 歲）！期末還剩下 ${fmtWan(total)} 的豐厚資產。`;
    } else {
      SFX.gameover();
      el.endingRibbon.textContent = `💔 挑戰失敗・止步於第 ${state.yearIndex} 年 (${2043 + state.yearIndex})`;
      el.endingRibbon.classList.add('fail');
      el.endingTitle.textContent = state.failReason === 'burnout'
        ? '過度焦慮，夫妻幸福度歸零了…'
        : '退休金提早耗盡破產了…';
      el.endingDesc.textContent = state.failReason === 'burnout'
        ? '理財是為了讓生活更幸福！太緊繃或過度省吃儉用會失去退休的意義，重新調整心態再試一次吧！'
        : '在股災低點賣光股票或沒有守住空頭水桶，會讓複利引擎熄火。下次試著信任 V8 水桶＋GK 動態提領！';
    }

    const extraSpent = state.totalRealSpent - state.fixedTotalRealSpent;
    el.endingStatsGrid.innerHTML = `
      <div class="summary-box">
        <div class="summary-box-label">我們 2073 期末資產</div>
        <div class="summary-box-val">${fmtWan(total)}</div>
      </div>
      <div class="summary-box">
        <div class="summary-box-label">實質月領生活費區間</div>
        <div class="summary-box-val">${state.minMonthlyReal.toFixed(1)}～${state.maxMonthlyReal.toFixed(1)} 萬</div>
      </div>
      <div class="summary-box">
        <div class="summary-box-label">GK 加薪 / 防禦 / 水桶擋災</div>
        <div class="summary-box-val">加${state.raises}次・減${state.cuts}次・擋${state.bucketSaves}次</div>
      </div>
      <div class="summary-box">
        <div class="summary-box-label">傳統固定 4% 幽靈結果</div>
        <div class="summary-box-val">${state.fixedBankruptYear ? `💀 第${state.fixedBankruptYear}年破產` : fmtWan(state.fixedWealth)}</div>
      </div>
    `;

    // 給老婆一眼看懂的「理財小結論」
    if (isWin && state.fixedBankruptYear) {
      el.endingInsight.textContent =
        `💡 看圖就秒懂！同樣一筆錢，傳統固定 4% 在第 ${state.fixedBankruptYear} 年就破產歸零；但你們靠「台幣定存空頭水桶（不賣便宜股票）＋GK 動態調節」，不但完美撐過最慘黑天鵝，最後還剩下 ${fmtWan(total)}！`;
    } else if (isWin && extraSpent > 200) {
      el.endingInsight.textContent =
        `💡 超讚收穫！相較於死板的固定 4%，GK 動態提領在好年景自動幫你們加薪 ${state.raises} 次，30 年累積多享受了約 ${fmtWan(extraSpent)} 的實質生活費，錢真的花在最美好的回憶上！`;
    } else if (isWin) {
      el.endingInsight.textContent =
        `💡 安心驗證！30 年來靠著全球分散 ETF 與定存水桶護盾，成功擋下 ${state.bucketSaves} 次空頭衝擊，不管市場怎麼震盪，生活都能穩穩過！`;
    } else {
      el.endingInsight.textContent =
        `💡 失敗是最好的模擬練習！試著在股災時「不要清倉股票」、活用「定存水桶＋GK 防禦」，你會發現同一關卡也能輕鬆通關！`;
    }

    el.endingModal.classList.remove('hidden');
    Board.drawEndingChart(el.endingChartCanvas, state.historyOurs, state.historyFixed, state.fixedBankruptYear);
  }

  // ==================== 事件監聽與跨裝置操作 ====================
  // 封面視角選擇
  document.querySelectorAll('.pill-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.pill-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      selectedPerspective = btn.dataset.perspective;
    });
  });

  // 情境彈窗內的視角切換
  el.scenarioPerspectivePills.querySelectorAll('.mini-pill').forEach(btn => {
    btn.addEventListener('click', () => {
      SFX.click();
      el.scenarioPerspectivePills.querySelectorAll('.mini-pill').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      selectedPerspective = btn.dataset.perspective;
      refreshScenarioCapitalNote();
    });
  });

  el.btnStartGame.addEventListener('click', () => startChapter1(selectedPerspective));
  el.btnJumpCh2.addEventListener('click', () => openScenarioModal(false));
  el.btnRoll.addEventListener('click', handleStepForward);

  el.btnSpeed.addEventListener('click', () => {
    SFX.click();
    speedMult = speedMult === 1 ? 2 : 1;
    Board.setSpeed(speedMult);
    el.btnSpeed.textContent = `⚡${speedMult}x`;
    el.btnSpeed.classList.toggle('active', speedMult === 2);
  });

  el.btnAuto.addEventListener('click', () => {
    SFX.click();
    if (autoMode) {
      stopAuto();
    } else {
      autoMode = true;
      el.btnAuto.classList.add('active');
      el.btnAuto.textContent = '⏸️暫停';
      if (!isBusy && !activeEvent) handleStepForward();
    }
  });

  el.btnMute.addEventListener('click', () => {
    const isM = SFX.toggleMute();
    el.btnMute.textContent = isM ? '🔇' : '🔊';
    el.btnMute.classList.toggle('active', isM);
  });

  el.btnHome.addEventListener('click', () => {
    SFX.click();
    stopAuto();
    hideAllModals();
    el.gameScreen.classList.remove('active');
    el.startScreen.classList.add('active');
    Board.startCoverMascot(el.coverMascotCanvas);
  });

  el.btnGotoCh2.addEventListener('click', () => openScenarioModal(true));
  el.btnReplayCh1.addEventListener('click', () => startChapter1(selectedPerspective));
  el.btnScenarioBack.addEventListener('click', () => {
    SFX.click();
    el.scenarioModal.classList.add('hidden');
    if (!state) {
      el.gameScreen.classList.remove('active');
      el.startScreen.classList.add('active');
      Board.startCoverMascot(el.coverMascotCanvas);
    } else if (state.chapter === 1 && state.finished) {
      el.ch1SummaryModal.classList.remove('hidden');
    }
  });

  el.btnTryOtherScenario.addEventListener('click', () => openScenarioModal(true));
  el.btnRestartAll.addEventListener('click', () => {
    SFX.click();
    stopAuto();
    hideAllModals();
    state = null;
    el.gameScreen.classList.remove('active');
    el.startScreen.classList.add('active');
    Board.startCoverMascot(el.coverMascotCanvas);
  });

  // 電腦鍵盤操作 (Space / Enter / 1-3 / 方向鍵 / F / M)
  window.addEventListener('keydown', (e) => {
    if (el.startScreen.classList.contains('active')) {
      if (e.code === 'Space' || e.code === 'Enter') {
        e.preventDefault();
        startChapter1(selectedPerspective);
      }
      return;
    }

    if (e.key === 'm' || e.key === 'M') {
      el.btnMute.click();
      return;
    }
    if (e.key === 'f' || e.key === 'F') {
      el.btnSpeed.click();
      return;
    }

    if (activeEvent) {
      const count = activeEvent.ev.choices.length;
      if (e.key === '1' && count >= 1) { e.preventDefault(); chooseEventOption(0); }
      else if (e.key === '2' && count >= 2) { e.preventDefault(); chooseEventOption(1); }
      else if (e.key === '3' && count >= 3) { e.preventDefault(); chooseEventOption(2); }
      else if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
        e.preventDefault();
        focusedChoiceIdx = (focusedChoiceIdx + 1) % count;
        updateChoiceFocus();
      } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
        e.preventDefault();
        focusedChoiceIdx = (focusedChoiceIdx - 1 + count) % count;
        updateChoiceFocus();
      } else if (e.code === 'Space' || e.code === 'Enter') {
        e.preventDefault();
        chooseEventOption(focusedChoiceIdx);
      }
      return;
    }

    // 遊戲進行中按 Space / Enter 擲骰推進
    if (
      el.ch1SummaryModal.classList.contains('hidden') &&
      el.scenarioModal.classList.contains('hidden') &&
      el.endingModal.classList.contains('hidden')
    ) {
      if (e.code === 'Space' || e.code === 'Enter') {
        e.preventDefault();
        handleStepForward();
      }
    }
  });

  // 鎖定 iOS Safari 手勢縮放與雙擊放大
  document.addEventListener('gesturestart', (e) => e.preventDefault(), { passive: false });
  let lastTouchEnd = 0;
  document.addEventListener('touchend', (e) => {
    const now = Date.now();
    if (now - lastTouchEnd <= 280) {
      e.preventDefault();
    }
    lastTouchEnd = now;
  }, { passive: false });

  window.addEventListener('resize', () => {
    if (el.gameScreen.classList.contains('active')) {
      Board.resize();
    }
  });

  // 啟動封面吉祥物動畫
  Board.startCoverMascot(el.coverMascotCanvas);
})();
