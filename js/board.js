// ============================================================
// AssetPoly — 溫暖馬卡龍插畫桌遊風 HTML5 Canvas 繪製引擎
// ============================================================
window.BoardRenderer = (function () {
  let canvas = null;
  let ctx = null;
  let width = 600;
  let height = 400;
  let dpr = 1;

  let tiles = [];
  let chapter = 1;
  let perspective = 'merged';
  let currentIdx = 0;

  // 棋子動畫狀態
  let pawnFromIdx = 0;
  let pawnToIdx = 0;
  let pawnAnim = 1; // 0..1
  let pawnSpeed = 1;
  let shieldAuraTimer = 0;
  let cheerTimer = 0;
  let diceTimer = 0;
  let diceValue = 6;

  // 粒子與飄浮文字
  let particles = [];
  let floaters = [];
  let rafId = null;
  let lastTime = 0;
  let clock = 0;

  // 封面吉祥物動畫
  let coverCanvas = null;
  let coverCtx = null;
  let coverRafId = null;

  function init(canvasEl) {
    canvas = canvasEl;
    ctx = canvas.getContext('2d');
    resize();
    if (!rafId) {
      lastTime = performance.now();
      rafId = requestAnimationFrame(loop);
    }
  }

  function resize() {
    if (!canvas) return;
    const rect = canvas.parentElement.getBoundingClientRect();
    width = Math.max(280, Math.floor(rect.width));
    height = Math.max(180, Math.floor(rect.height));
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    layoutTiles();
  }

  function setBoard(ch, tileSpecs, persp, activeIdx) {
    chapter = ch;
    perspective = persp || 'merged';
    tiles = tileSpecs.map((t, i) => Object.assign({ index: i, visited: i <= activeIdx }, t));
    currentIdx = activeIdx;
    pawnFromIdx = activeIdx;
    pawnToIdx = activeIdx;
    pawnAnim = 1;
    particles = [];
    floaters = [];
    layoutTiles();
  }

  function updateTile(idx, patch) {
    if (tiles[idx]) {
      Object.assign(tiles[idx], patch);
    }
  }

  function setSpeed(mult) {
    pawnSpeed = mult;
  }

  function movePawnTo(nextIdx, opts = {}) {
    pawnFromIdx = currentIdx;
    pawnToIdx = nextIdx;
    currentIdx = nextIdx;
    pawnAnim = 0;
    diceValue = 1 + Math.floor(Math.random() * 6);
    diceTimer = 0.55;
    if (tiles[nextIdx]) tiles[nextIdx].visited = true;
    if (opts.shield) shieldAuraTimer = 1.6;
    if (opts.cheer) cheerTimer = 1.6;
  }

  function spawnFloater(text, color = '#4A3B47', tileIdx = currentIdx, offsetY = 0) {
    const t = tiles[tileIdx] || tiles[0];
    if (!t) return;
    floaters.push({
      x: t.x,
      y: t.y - t.h * 0.45 + offsetY,
      vy: -34,
      text,
      color,
      life: 1.5,
      maxLife: 1.5
    });
  }

  function spawnBurst(kind = 'coin', tileIdx = currentIdx, count = 14) {
    const t = tiles[tileIdx] || tiles[0];
    if (!t) return;
    const colors =
      kind === 'confetti' ? ['#FF8DA1', '#FFD166', '#5BB8E8', '#52C482', '#B39DDB'] :
      kind === 'shield'   ? ['#5BB8E8', '#A5E3FF', '#FFFFFF'] :
      kind === 'warn'     ? ['#F26A6A', '#FFB36B', '#8C9EB5'] :
                            ['#FFD166', '#FFE699', '#FFB830'];
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.5;
      const spd = 45 + Math.random() * 95;
      particles.push({
        x: t.x,
        y: t.y - 6,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 35,
        size: 3.5 + Math.random() * 4.5,
        color: colors[i % colors.length],
        life: 0.9 + Math.random() * 0.5,
        maxLife: 1.4,
        shape: kind === 'confetti' ? 'rect' : 'circle',
        rot: Math.random() * Math.PI
      });
    }
  }

  // ---- 計算蛇形棋盤座標 (自動適配手機直立 / 電腦寬螢幕) ----
  function layoutTiles() {
    const n = tiles.length;
    if (n === 0) return;

    const isPortrait = height > width * 1.05;
    let cols, rows;
    if (n <= 18) {
      if (isPortrait) { cols = 3; rows = 6; }
      else if (width < 520) { cols = 4; rows = 5; }
      else { cols = 6; rows = 3; }
    } else {
      // 30 tiles (Chapter 2)
      if (isPortrait) { cols = 5; rows = 6; }
      else { cols = 6; rows = 5; }
    }

    const padX = Math.max(18, width * 0.045);
    const padY = Math.max(22, height * 0.075);
    const usableW = width - padX * 2;
    const usableH = height - padY * 2;
    const cellW = usableW / cols;
    const cellH = usableH / rows;
    const tileW = Math.min(cellW * 0.84, 118);
    const tileH = Math.min(cellH * 0.78, 72);

    for (let i = 0; i < n; i++) {
      const r = Math.floor(i / cols);
      const rawC = i % cols;
      // 蛇形路徑：偶數列由左至右，奇數列由右至左
      const c = (r % 2 === 0) ? rawC : (cols - 1 - rawC);
      tiles[i].x = padX + cellW * (c + 0.5);
      tiles[i].y = padY + cellH * (r + 0.5);
      tiles[i].w = tileW;
      tiles[i].h = tileH;
    }
  }

  function loop(now) {
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;
    clock += dt;

    if (pawnAnim < 1) {
      pawnAnim = Math.min(1, pawnAnim + dt * (2.6 * pawnSpeed));
    }
    if (shieldAuraTimer > 0) shieldAuraTimer = Math.max(0, shieldAuraTimer - dt);
    if (cheerTimer > 0) cheerTimer = Math.max(0, cheerTimer - dt);
    if (diceTimer > 0) diceTimer = Math.max(0, diceTimer - dt);

    // Update particles
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 170 * dt;
      p.rot += 5 * dt;
      if (p.life <= 0) particles.splice(i, 1);
    }

    // Update floaters
    for (let i = floaters.length - 1; i >= 0; i--) {
      const f = floaters[i];
      f.life -= dt;
      f.y += f.vy * dt;
      if (f.life <= 0) floaters.splice(i, 1);
    }

    draw();
    rafId = requestAnimationFrame(loop);
  }

  function drawRoundedRect(c, x, y, w, h, r) {
    const rr = Math.min(r, w / 2, h / 2);
    c.beginPath();
    c.moveTo(x + rr, y);
    c.arcTo(x + w, y, x + w, y + h, rr);
    c.arcTo(x + w, y + h, x, y + h, rr);
    c.arcTo(x, y + h, x, y, rr);
    c.arcTo(x, y, x + w, y, rr);
    c.closePath();
  }

  function drawBackground() {
    // 溫暖馬卡龍桌遊底盤
    const grad = ctx.createLinearGradient(0, 0, 0, height);
    if (chapter === 1) {
      grad.addColorStop(0, '#FFF7E8');
      grad.addColorStop(1, '#F6ECD8');
    } else {
      grad.addColorStop(0, '#EEF9FF');
      grad.addColorStop(1, '#F7F1E1');
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    // 柔和草地／海邊裝飾波紋
    ctx.save();
    ctx.globalAlpha = 0.28;
    ctx.fillStyle = chapter === 1 ? '#BCE8C0' : '#B5E4FA';
    ctx.beginPath();
    ctx.ellipse(width * 0.14, height * 0.16, width * 0.18, height * 0.14, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = chapter === 1 ? '#FFE0B5' : '#C4EDC9';
    ctx.beginPath();
    ctx.ellipse(width * 0.86, height * 0.86, width * 0.22, height * 0.16, 0, 0, Math.PI * 2);
    ctx.fill();

    // 淡雅桌遊方格點點紋理
    ctx.fillStyle = '#D9C3A3';
    for (let x = 22; x < width; x += 38) {
      for (let y = 22; y < height; y += 38) {
        ctx.beginPath();
        ctx.arc(x, y, 1.3, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  function drawPathLines() {
    if (tiles.length < 2) return;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // 底層寬道路
    ctx.beginPath();
    ctx.moveTo(tiles[0].x, tiles[0].y);
    for (let i = 1; i < tiles.length; i++) {
      ctx.lineTo(tiles[i].x, tiles[i].y);
    }
    ctx.strokeStyle = 'rgba(222, 198, 166, 0.55)';
    ctx.lineWidth = 10;
    ctx.stroke();

    // 已走過的溫暖粉紅/薄荷路徑
    if (currentIdx > 0) {
      ctx.beginPath();
      ctx.moveTo(tiles[0].x, tiles[0].y);
      for (let i = 1; i <= currentIdx; i++) {
        ctx.lineTo(tiles[i].x, tiles[i].y);
      }
      ctx.strokeStyle = chapter === 1 ? 'rgba(255, 158, 170, 0.65)' : 'rgba(82, 196, 130, 0.65)';
      ctx.lineWidth = 5;
      ctx.stroke();
    }

    // 虛線腳印感
    ctx.setLineDash([5, 7]);
    ctx.beginPath();
    ctx.moveTo(tiles[0].x, tiles[0].y);
    for (let i = 1; i < tiles.length; i++) {
      ctx.lineTo(tiles[i].x, tiles[i].y);
    }
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.8)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  }

  function getTilePalette(t) {
    if (t.mood === 'crash') return { bg: '#FFE3E3', border: '#F27D7D', lip: '#E09A9A', txt: '#A62B2B' };
    if (t.mood === 'raise') return { bg: '#F0E8FF', border: '#9F85E0', lip: '#BFAEE8', txt: '#56399E' };
    if (t.mood === 'shield') return { bg: '#E0F4FF', border: '#5BB8E8', lip: '#9AD4F2', txt: '#1A628A' };
    if (t.special === 'start' || t.special === 'finish') return { bg: '#FFF2CC', border: '#F2B632', lip: '#E3C06B', txt: '#8C5B00' };
    if (t.special === 'chance') return { bg: '#E3F7FF', border: '#4DB6E8', lip: '#9DD6F2', txt: '#18638C' };
    if (t.special === 'fate') return { bg: '#FFF0DF', border: '#F29446', lip: '#E8B68B', txt: '#9C4D0C' };
    if (t.special === 'dream') return { bg: '#FFEAF1', border: '#FF7FA0', lip: '#EBA8BC', txt: '#A6284C' };
    if (t.special === 'bonus') return { bg: '#F1EAFF', border: '#9B7EE6', lip: '#C2B0EB', txt: '#53359E' };
    if (t.special === 'event') return { bg: '#FFE9EE', border: '#FF8DA1', lip: '#EBB0BC', txt: '#A12E48' };
    if (t.visited) return { bg: '#EAFAEF', border: '#6CCB94', lip: '#A4DDBB', txt: '#1E7042' };
    return { bg: '#FFFFFF', border: '#E6D4B8', lip: '#D8C2A2', txt: '#6E5A68' };
  }

  function drawTiles() {
    for (let i = 0; i < tiles.length; i++) {
      const t = tiles[i];
      const pal = getTilePalette(t);
      const isCurrent = (i === currentIdx);
      const x = t.x - t.w / 2;
      const y = t.y - t.h / 2;

      ctx.save();
      // 當前格子的呼吸發光光環
      if (isCurrent) {
        const pulse = 1 + Math.sin(clock * 5) * 0.06;
        ctx.save();
        ctx.translate(t.x, t.y);
        ctx.scale(pulse, pulse);
        drawRoundedRect(ctx, -t.w / 2 - 4, -t.h / 2 - 4, t.w + 8, t.h + 8, 14);
        ctx.fillStyle = 'rgba(255, 196, 77, 0.36)';
        ctx.fill();
        ctx.restore();
      }

      // 桌遊積木底層厚度
      drawRoundedRect(ctx, x, y + 3.5, t.w, t.h, 11);
      ctx.fillStyle = pal.lip;
      ctx.fill();

      // 格子主體
      drawRoundedRect(ctx, x, y, t.w, t.h, 11);
      ctx.fillStyle = pal.bg;
      ctx.fill();
      ctx.lineWidth = isCurrent ? 2.6 : 1.7;
      ctx.strokeStyle = isCurrent ? '#FF9800' : pal.border;
      ctx.stroke();

      // 年份 + 小圖示 + 簡短標籤
      const compact = t.h < 46 || t.w < 60;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      if (compact) {
        ctx.font = '700 10px "PingFang TC", "Microsoft JhengHei", sans-serif';
        ctx.fillStyle = pal.txt;
        ctx.fillText(String(t.year), t.x, t.y - t.h * 0.22);
        ctx.font = '13px sans-serif';
        ctx.fillText(t.icon || '🪙', t.x, t.y + t.h * 0.16);
      } else {
        ctx.font = '800 11px "PingFang TC", "Microsoft JhengHei", sans-serif';
        ctx.fillStyle = pal.txt;
        ctx.fillText(String(t.year), t.x - t.w * 0.17, t.y - t.h * 0.22);

        ctx.font = '14px sans-serif';
        ctx.fillText(t.icon || '🪙', t.x + t.w * 0.25, t.y - t.h * 0.20);

        if (t.tag) {
          ctx.font = '700 10px "PingFang TC", "Microsoft JhengHei", sans-serif';
          ctx.fillStyle = '#5A4A56';
          const lbl = t.tag.length > 5 ? t.tag.slice(0, 5) : t.tag;
          ctx.fillText(lbl, t.x, t.y + t.h * 0.22);
        }
      }

      ctx.restore();
    }
  }

  // ---- 繪製超可愛 Q 版老婆 / 老公棋子 ----
  function drawMiniPerson(c, x, y, role, scale = 1, cheering = false) {
    c.save();
    c.translate(x, y);
    c.scale(scale, scale);

    // 底部陰影
    c.fillStyle = 'rgba(80, 55, 40, 0.22)';
    c.beginPath();
    c.ellipse(0, 12, 10, 4, 0, 0, Math.PI * 2);
    c.fill();

    // 身體 (馬卡龍衣服)
    c.fillStyle = role === 'wife' ? '#FF8DA1' : '#5BB8E8';
    c.strokeStyle = '#4A3B47';
    c.lineWidth = 1.6;
    drawRoundedRect(c, -7.5, 0, 15, 11.5, 5);
    c.fill();
    c.stroke();

    // 小手揮舞
    if (cheering) {
      c.strokeStyle = '#FFD9C0';
      c.lineWidth = 2.8;
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(-7, 3); c.lineTo(-12, -3);
      c.moveTo(7, 3);  c.lineTo(12, -3);
      c.stroke();
    }

    // 頭髮後層 (老婆可愛鮑伯頭)
    if (role === 'wife') {
      c.fillStyle = '#6B4433';
      c.beginPath();
      c.arc(0, -6, 10.5, 0, Math.PI * 2);
      c.fill();
    }

    // 圓圓臉蛋
    c.fillStyle = '#FFE3CE';
    c.strokeStyle = '#4A3B47';
    c.lineWidth = 1.6;
    c.beginPath();
    c.arc(0, -6.5, 8.6, 0, Math.PI * 2);
    c.fill();
    c.stroke();

    // 瀏海與髮飾
    c.fillStyle = role === 'wife' ? '#6B4433' : '#4A3832';
    c.beginPath();
    c.arc(0, -8.5, 8.6, Math.PI, Math.PI * 2);
    c.fill();

    if (role === 'wife') {
      // 小金髮夾
      c.fillStyle = '#FFD166';
      c.fillRect(3.2, -13.2, 4.5, 2.2);
    }

    // 眼睛
    c.fillStyle = '#3E2D38';
    if (cheering) {
      // 笑成彎彎眼 ^_^
      c.strokeStyle = '#3E2D38';
      c.lineWidth = 1.5;
      c.beginPath();
      c.arc(-3, -6.2, 1.8, Math.PI, 0);
      c.stroke();
      c.beginPath();
      c.arc(3, -6.2, 1.8, Math.PI, 0);
      c.stroke();
    } else {
      c.beginPath();
      c.arc(-3, -6.5, 1.3, 0, Math.PI * 2);
      c.arc(3, -6.5, 1.3, 0, Math.PI * 2);
      c.fill();
    }

    // 老公圓框眼鏡
    if (role === 'husband') {
      c.strokeStyle = '#4A3B47';
      c.lineWidth = 1.05;
      c.beginPath();
      c.arc(-3, -6.5, 2.6, 0, Math.PI * 2);
      c.stroke();
      c.beginPath();
      c.arc(3, -6.5, 2.6, 0, Math.PI * 2);
      c.stroke();
      c.beginPath();
      c.moveTo(-0.4, -6.5); c.lineTo(0.4, -6.5);
      c.stroke();
    }

    // 腮紅 + 微笑
    c.fillStyle = 'rgba(255, 130, 150, 0.5)';
    c.beginPath();
    c.arc(-5.3, -4.3, 1.6, 0, Math.PI * 2);
    c.arc(5.3, -4.3, 1.6, 0, Math.PI * 2);
    c.fill();

    c.strokeStyle = '#B85A6A';
    c.lineWidth = 1.3;
    c.beginPath();
    c.arc(0, -4.2, 2.1, 0.15 * Math.PI, 0.85 * Math.PI);
    c.stroke();

    c.restore();
  }

  function drawPawn() {
    const tFrom = tiles[pawnFromIdx] || tiles[0];
    const tTo = tiles[pawnToIdx] || tiles[0];
    if (!tFrom || !tTo) return;

    // Ease out cubic
    const ease = 1 - Math.pow(1 - pawnAnim, 3);
    const x = tFrom.x + (tTo.x - tFrom.x) * ease;
    const baseY = tFrom.y + (tTo.y - tFrom.y) * ease;
    const hopArc = pawnAnim < 1 ? Math.sin(pawnAnim * Math.PI) * 26 : Math.abs(Math.sin(clock * 3.2)) * 3;
    const y = baseY - 12 - hopArc;

    const cheering = cheerTimer > 0;
    const scale = width < 440 ? 0.88 : 1.05;

    // 空頭水桶保護光盾！
    if (shieldAuraTimer > 0) {
      ctx.save();
      ctx.globalAlpha = Math.min(0.65, shieldAuraTimer);
      ctx.strokeStyle = '#5BB8E8';
      ctx.fillStyle = 'rgba(130, 212, 255, 0.28)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(x, y - 2, 28 * scale, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    if (perspective === 'merged') {
      drawMiniPerson(ctx, x - 9 * scale, y, 'husband', scale, cheering);
      drawMiniPerson(ctx, x + 9 * scale, y + 1, 'wife', scale, cheering);
      // 兩人頭頂漂浮小愛心
      ctx.save();
      ctx.font = `${Math.round(11 * scale)}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillText('❤️', x, y - 21 * scale - Math.sin(clock * 4) * 2);
      ctx.restore();
    } else if (perspective === 'wife') {
      drawMiniPerson(ctx, x, y, 'wife', scale * 1.15, cheering);
    } else {
      drawMiniPerson(ctx, x, y, 'husband', scale * 1.15, cheering);
    }
  }

  function drawDice() {
    if (diceTimer <= 0) return;
    const size = 40;
    const x = width - size - 16;
    const y = 16;
    const val = diceTimer > 0.22 ? (1 + Math.floor((clock * 24) % 6)) : diceValue;

    ctx.save();
    ctx.translate(x + size / 2, y + size / 2);
    if (diceTimer > 0.22) {
      ctx.rotate(Math.sin(clock * 32) * 0.35);
    }
    drawRoundedRect(ctx, -size / 2, -size / 2, size, size, 10);
    ctx.fillStyle = '#FFFDF7';
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = '#F2B632';
    ctx.stroke();

    // 骰子點數
    const pips = {
      1: [[0, 0]],
      2: [[-8, -8], [8, 8]],
      3: [[-8, -8], [0, 0], [8, 8]],
      4: [[-8, -8], [8, -8], [-8, 8], [8, 8]],
      5: [[-8, -8], [8, -8], [0, 0], [-8, 8], [8, 8]],
      6: [[-8, -9], [8, -9], [-8, 0], [8, 0], [-8, 9], [8, 9]]
    }[val];
    ctx.fillStyle = val === 1 ? '#FF6B7D' : '#4A3B47';
    pips.forEach(([px, py]) => {
      ctx.beginPath();
      ctx.arc(px, py, val === 1 ? 4.2 : 3.2, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.restore();
  }

  function drawEffects() {
    // 粒子
    for (const p of particles) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      if (p.shape === 'rect') {
        ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.65);
      } else {
        ctx.beginPath();
        ctx.arc(0, 0, p.size * 0.55, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // 飄浮文字
    for (const f of floaters) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, f.life / (f.maxLife * 0.4));
      ctx.font = '900 13px "PingFang TC", "Microsoft JhengHei", sans-serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = 4;
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.95)';
      ctx.strokeText(f.text, f.x, f.y);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x, f.y);
      ctx.restore();
    }
  }

  function draw() {
    if (!ctx) return;
    drawBackground();
    drawPathLines();
    drawTiles();
    drawPawn();
    drawDice();
    drawEffects();
  }

  // ==================== 封面可愛夫妻動態插畫 ====================
  function startCoverMascot(canvasEl) {
    coverCanvas = canvasEl;
    if (!coverCanvas) return;
    coverCtx = coverCanvas.getContext('2d');
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    coverCanvas.width = 280 * ratio;
    coverCanvas.height = 120 * ratio;
    coverCtx.setTransform(ratio, 0, 0, ratio, 0, 0);

    let t = 0;
    function tick() {
      t += 0.035;
      const c = coverCtx;
      c.clearRect(0, 0, 280, 120);

      // 柔和彩虹拱門
      const rainbow = ['#FFB3BA', '#FFDFBA', '#FFFFBA', '#BAFFC9', '#BAE1FF'];
      rainbow.forEach((col, i) => {
        c.strokeStyle = col;
        c.lineWidth = 4;
        c.beginPath();
        c.arc(140, 108, 92 - i * 4.5, Math.PI * 1.1, Math.PI * 1.9);
        c.stroke();
      });

      // 飄浮白雲
      c.fillStyle = 'rgba(255,255,255,0.9)';
      const cx1 = 44 + Math.sin(t * 0.7) * 6;
      c.beginPath();
      c.arc(cx1, 28, 12, 0, Math.PI * 2);
      c.arc(cx1 + 12, 24, 14, 0, Math.PI * 2);
      c.arc(cx1 + 24, 28, 11, 0, Math.PI * 2);
      c.fill();

      // 溫馨小木屋
      c.fillStyle = '#FFE5B4';
      c.strokeStyle = '#8C6249';
      c.lineWidth = 2;
      c.fillRect(196, 62, 46, 34);
      c.strokeRect(196, 62, 46, 34);
      c.fillStyle = '#FF8DA1';
      c.beginPath();
      c.moveTo(189, 64); c.lineTo(219, 40); c.lineTo(249, 64); c.closePath();
      c.fill(); c.stroke();
      c.fillStyle = '#9E7358';
      c.fillRect(213, 76, 12, 20);

      // 小金幣漂浮
      const coinY = 46 + Math.sin(t * 2) * 5;
      c.fillStyle = '#FFD166';
      c.strokeStyle = '#C98A00';
      c.lineWidth = 1.8;
      c.beginPath();
      c.arc(64, coinY, 11, 0, Math.PI * 2);
      c.fill(); c.stroke();
      c.fillStyle = '#9A6300';
      c.font = '900 11px sans-serif';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText('$', 64, coinY + 0.5);

      // Q 版夫妻開心地輕輕彈跳
      const bounce = Math.abs(Math.sin(t * 2.2)) * 5;
      drawMiniPerson(c, 120, 84 - bounce, 'husband', 1.4, true);
      drawMiniPerson(c, 152, 85 - bounce, 'wife', 1.4, true);

      c.font = '14px sans-serif';
      c.fillText('❤️', 136, 48 - Math.sin(t * 2.5) * 3);

      coverRafId = requestAnimationFrame(tick);
    }
    if (!coverRafId) coverRafId = requestAnimationFrame(tick);
  }

  function stopCoverMascot() {
    if (coverRafId) {
      cancelAnimationFrame(coverRafId);
      coverRafId = null;
    }
  }

  // ==================== 結局 30 年資產對照折線圖 ====================
  function drawEndingChart(canvasEl, historyOurs, historyFixed, bankruptYear) {
    if (!canvasEl) return;
    const c = canvasEl.getContext('2d');
    const w = 520;
    const h = 165;
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    canvasEl.width = w * ratio;
    canvasEl.height = h * ratio;
    c.setTransform(ratio, 0, 0, ratio, 0, 0);

    c.clearRect(0, 0, w, h);

    const padL = 48, padR = 16, padT = 16, padB = 26;
    const plotW = w - padL - padR;
    const plotH = h - padT - padB;

    const maxVal = Math.max(
      1000,
      ...historyOurs,
      ...historyFixed
    ) * 1.1;

    // 水平參考線
    c.strokeStyle = '#EFE2CE';
    c.lineWidth = 1;
    c.font = '700 10px "PingFang TC", sans-serif';
    c.fillStyle = '#8E7B8A';
    c.textAlign = 'right';
    c.textBaseline = 'middle';

    for (let i = 0; i <= 3; i++) {
      const val = (maxVal / 3) * i;
      const py = padT + plotH - (val / maxVal) * plotH;
      c.beginPath();
      c.moveTo(padL, py);
      c.lineTo(w - padR, py);
      c.stroke();
      c.fillText(Math.round(val) + '萬', padL - 6, py);
    }

    // X 軸年份標籤
    c.textAlign = 'center';
    c.textBaseline = 'top';
    [0, 10, 20, 30].forEach(yr => {
      const px = padL + (yr / 30) * plotW;
      c.fillText(String(2043 + yr), px, h - padB + 6);
    });

    function toX(i) { return padL + (i / 30) * plotW; }
    function toY(v) { return padT + plotH - (Math.max(0, v) / maxVal) * plotH; }

    // 畫「傳統固定 4% 幽靈線」 (珊瑚紅虛線)
    c.save();
    c.strokeStyle = '#E06666';
    c.lineWidth = 2.4;
    c.setLineDash([6, 4]);
    c.beginPath();
    historyFixed.forEach((v, i) => {
      const px = toX(i), py = toY(v);
      if (i === 0) c.moveTo(px, py);
      else c.lineTo(px, py);
    });
    c.stroke();
    c.restore();

    // 若固定 4% 破產，標記 💀
    if (bankruptYear) {
      const bx = toX(bankruptYear);
      const by = toY(0);
      c.fillStyle = '#C93434';
      c.beginPath();
      c.arc(bx, by, 4.5, 0, Math.PI * 2);
      c.fill();
      c.font = '800 11px "PingFang TC", sans-serif';
      c.textAlign = 'center';
      c.fillText(`💀 第${bankruptYear}年破產`, bx, by - 14);
    }

    // 畫「我們的 GK + 水桶線」 (薄荷綠實線＋淡漸層面積)
    const areaGrad = c.createLinearGradient(0, padT, 0, padT + plotH);
    areaGrad.addColorStop(0, 'rgba(82, 196, 130, 0.28)');
    areaGrad.addColorStop(1, 'rgba(82, 196, 130, 0.02)');
    c.fillStyle = areaGrad;
    c.beginPath();
    historyOurs.forEach((v, i) => {
      const px = toX(i), py = toY(v);
      if (i === 0) c.moveTo(px, py);
      else c.lineTo(px, py);
    });
    c.lineTo(toX(historyOurs.length - 1), padT + plotH);
    c.lineTo(toX(0), padT + plotH);
    c.closePath();
    c.fill();

    c.strokeStyle = '#38A869';
    c.lineWidth = 3;
    c.beginPath();
    historyOurs.forEach((v, i) => {
      const px = toX(i), py = toY(v);
      if (i === 0) c.moveTo(px, py);
      else c.lineTo(px, py);
    });
    c.stroke();
  }

  return {
    init,
    resize,
    setBoard,
    updateTile,
    setSpeed,
    movePawnTo,
    spawnFloater,
    spawnBurst,
    startCoverMascot,
    stopCoverMascot,
    drawEndingChart
  };
})();
