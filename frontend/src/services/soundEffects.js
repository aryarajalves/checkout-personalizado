/**
 * AuraPay Sound Effects Engine
 * Sintetizador nativo de áudio via Web Audio API.
 * Permite reproduzir efeitos sonoros de alta fidelidade sem depender de arquivos externos pesados.
 */

class SoundEffectsEngine {
  constructor() {
    this.audioCtx = null;
  }

  getAudioContext() {
    if (typeof window === 'undefined') return null;
    if (!this.audioCtx) {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (AudioContextClass) {
        this.audioCtx = new AudioContextClass();
      }
    }
    if (this.audioCtx && this.audioCtx.state === 'suspended') {
      this.audioCtx.resume();
    }
    return this.audioCtx;
  }

  /**
   * Som Clássico Cha-Ching: Campainha de caixa registradora + deslizamento de moedas
   */
  playChaching() {
    const ctx = this.getAudioContext();
    if (!ctx) return;

    const now = ctx.currentTime;

    // Tom alto de sino da gaveta (Campainha)
    const bellOsc = ctx.createOscillator();
    const bellGain = ctx.createGain();
    bellOsc.type = 'sine';
    bellOsc.frequency.setValueAtTime(1400, now);
    bellOsc.frequency.exponentialRampToValueAtTime(1850, now + 0.08);

    bellGain.gain.setValueAtTime(0.4, now);
    bellGain.gain.exponentialRampToValueAtTime(0.001, now + 0.6);

    bellOsc.connect(bellGain);
    bellGain.connect(ctx.destination);
    bellOsc.start(now);
    bellOsc.stop(now + 0.6);

    // Efeito metálico subsequente (slide da gaveta)
    const slideOsc = ctx.createOscillator();
    const slideGain = ctx.createGain();
    slideOsc.type = 'triangle';
    slideOsc.frequency.setValueAtTime(900, now + 0.05);
    slideOsc.frequency.exponentialRampToValueAtTime(2200, now + 0.25);

    slideGain.gain.setValueAtTime(0.2, now + 0.05);
    slideGain.gain.exponentialRampToValueAtTime(0.001, now + 0.7);

    slideOsc.connect(slideGain);
    slideGain.connect(ctx.destination);
    slideOsc.start(now + 0.05);
    slideOsc.stop(now + 0.7);
  }

  /**
   * Som de Moedas (Coins - estilo Mario Bros)
   */
  playCoins() {
    const ctx = this.getAudioContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(987.77, now); // B5
    osc.frequency.setValueAtTime(1318.51, now + 0.08); // E6

    gain.gain.setValueAtTime(0.35, now);
    gain.gain.setValueAtTime(0.35, now + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.45);
  }

  /**
   * Som de Sino de Wall Street
   */
  playBell() {
    const ctx = this.getAudioContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const frequencies = [587.33, 880, 1174.66]; // D5, A5, D6
    frequencies.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);

      const initialVol = 0.25 / (idx + 1);
      gain.gain.setValueAtTime(initialVol, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.2);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 1.2);
    });
  }

  /**
   * Som de Level Up (Arpeggio Ascendente)
   */
  playLevelUp() {
    const ctx = this.getAudioContext();
    if (!ctx) return;

    const notes = [523.25, 659.25, 783.99, 1046.50]; // C5, E5, G5, C6
    const now = ctx.currentTime;

    notes.forEach((freq, i) => {
      const noteTime = now + i * 0.09;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, noteTime);

      gain.gain.setValueAtTime(0.3, noteTime);
      gain.gain.exponentialRampToValueAtTime(0.001, noteTime + 0.35);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(noteTime);
      osc.stop(noteTime + 0.35);
    });
  }

  /**
   * Fanfarra Triunfal Épica (Para bater metas e desbloquear marcos de 6D, 7D, 8D)
   */
  playFanfare() {
    const ctx = this.getAudioContext();
    if (!ctx) return;

    const fanfareChords = [
      { time: 0.0, freq: 587.33, dur: 0.15 }, // D5
      { time: 0.15, freq: 587.33, dur: 0.15 }, // D5
      { time: 0.30, freq: 587.33, dur: 0.15 }, // D5
      { time: 0.45, freq: 880.00, dur: 0.6 },  // A5
    ];

    const now = ctx.currentTime;
    fanfareChords.forEach((item) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(item.freq, now + item.time);

      gain.gain.setValueAtTime(0.25, now + item.time);
      gain.gain.exponentialRampToValueAtTime(0.001, now + item.time + item.dur);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + item.time);
      osc.stop(now + item.time + item.dur);
    });
  }

  /**
   * Toca áudio customizado a partir de uma URL (ex: arquivo MP3 hospedado)
   */
  playCustomSound(url) {
    if (!url) return;
    try {
      const audio = new Audio(url);
      audio.play().catch((err) => {
        console.warn('Erro ao tocar áudio customizado:', err);
      });
    } catch (err) {
      console.warn('Falha na inicialização do objeto Audio:', err);
    }
  }

  /**
   * Dispara o efeito sonoro de acordo com o código configurado
   */
  playSoundByCode(code = 'chaching', customUrl = null) {
    if (code === 'none') return;
    if (code === 'custom' && customUrl) {
      this.playCustomSound(customUrl);
      return;
    }

    switch (code) {
      case 'coins':
        this.playCoins();
        break;
      case 'bell':
        this.playBell();
        break;
      case 'level_up':
        this.playLevelUp();
        break;
      case 'fanfare':
        this.playFanfare();
        break;
      case 'chaching':
      default:
        this.playChaching();
        break;
    }
  }
}

export const soundEffects = new SoundEffectsEngine();
export default soundEffects;

