// ============================================================
// AssetPoly — 純 Web Audio API 溫馨木琴／八音盒 BGM 與桌遊音效
// 嚴格遵守 iOS Safari / LINE 內建瀏覽器規範：第一次點擊 Start 後才初始化
// ============================================================
window.SoundFX = (function () {
  let ctx = null;
  let muted = false;
  let bgmTimer = null;
  let bgmStep = 0;
  let bgmMode = 'ch1'; // 'ch1' | 'ch2'

  // 溫暖大調五聲音階旋律 (頻率 Hz)
  const MELODY_CH1 = [
    523.25, 659.25, 783.99, 659.25,  // C5 E5 G5 E5
    587.33, 739.99, 880.00, 739.99,  // D5 F#5 A5 F#5 -> warm sparkle
    440.00, 523.25, 659.25, 523.25,  // A4 C5 E5 C5
    392.00, 493.88, 587.33, 659.25   // G4 B4 D5 E5
  ];

  const MELODY_CH2 = [
    523.25, 587.33, 659.25, 783.99,
    880.00, 783.99, 659.25, 523.25,
    440.00, 523.25, 587.33, 659.25,
    587.33, 523.25, 392.00, 440.00
  ];

  const BASS_NOTES = [261.63, 293.66, 220.00, 196.00]; // C4 D4 A3 G3

  function init() {
    if (!ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        ctx = new AudioCtx();
      }
    }
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    startBgm();
  }

  function playTone(freq, duration, type = 'sine', volume = 0.08, delay = 0) {
    if (!ctx || muted) return;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.001, volume), now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  function startBgm() {
    if (bgmTimer || !ctx) return;
    bgmTimer = setInterval(() => {
      if (muted || !ctx || ctx.state !== 'running') return;
      const melody = bgmMode === 'ch2' ? MELODY_CH2 : MELODY_CH1;
      const note = melody[bgmStep % melody.length];
      // 柔和木琴／八音盒感
      playTone(note, 0.34, 'triangle', 0.032, 0);
      playTone(note * 2, 0.14, 'sine', 0.010, 0);

      // 每 4 拍柔和低音
      if (bgmStep % 4 === 0) {
        const bass = BASS_NOTES[Math.floor((bgmStep % 16) / 4)];
        playTone(bass, 0.72, 'sine', 0.026, 0);
      }
      bgmStep = (bgmStep + 1) % 64;
    }, 460);
  }

  function setMode(mode) {
    bgmMode = mode;
  }

  function toggleMute() {
    muted = !muted;
    return muted;
  }

  function isMuted() {
    return muted;
  }

  // ---- 遊戲互動音效 ----
  function click() {
    playTone(660, 0.07, 'triangle', 0.07, 0);
    playTone(880, 0.06, 'sine', 0.05, 0.03);
  }

  function diceRoll() {
    for (let i = 0; i < 4; i++) {
      playTone(320 + i * 75 + Math.random() * 40, 0.05, 'square', 0.035, i * 0.045);
    }
  }

  function hop() {
    if (!ctx || muted) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(340, now);
    osc.frequency.exponentialRampToValueAtTime(590, now + 0.11);
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.14);
  }

  function coin() {
    playTone(987.77, 0.11, 'triangle', 0.08, 0);      // B5
    playTone(1318.51, 0.22, 'sine', 0.08, 0.075);     // E6
  }

  function shield() {
    playTone(440, 0.16, 'triangle', 0.08, 0);
    playTone(554.37, 0.18, 'triangle', 0.08, 0.08);
    playTone(659.25, 0.28, 'sine', 0.09, 0.16);
  }

  function milestone() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, i) => playTone(n, 0.22, 'triangle', 0.09, i * 0.08));
  }

  function raise() {
    const notes = [587.33, 739.99, 880.0, 1174.66];
    notes.forEach((n, i) => playTone(n, 0.24, 'triangle', 0.09, i * 0.07));
  }

  function warning() {
    playTone(260, 0.18, 'sawtooth', 0.05, 0);
    playTone(210, 0.26, 'sawtooth', 0.05, 0.12);
  }

  function victory() {
    const fanfare = [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5];
    const delays  = [0, 0.1, 0.2, 0.32, 0.48, 0.58];
    fanfare.forEach((n, i) => playTone(n, 0.28, 'triangle', 0.1, delays[i]));
  }

  function gameover() {
    const sad = [392.0, 349.23, 329.63, 261.63];
    sad.forEach((n, i) => playTone(n, 0.32, 'triangle', 0.08, i * 0.18));
  }

  return {
    init,
    setMode,
    toggleMute,
    isMuted,
    click,
    diceRoll,
    hop,
    coin,
    shield,
    milestone,
    raise,
    warning,
    victory,
    gameover
  };
})();
