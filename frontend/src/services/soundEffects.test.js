import { describe, it, expect, vi, beforeEach } from 'vitest';
import { soundEffects } from './soundEffects';

describe('SoundEffectsEngine', () => {
  let mockAudioContext;
  let mockOscillator;
  let mockGain;

  beforeEach(() => {
    mockOscillator = {
      type: 'sine',
      frequency: {
        setValueAtTime: vi.fn(),
        exponentialRampToValueAtTime: vi.fn(),
      },
      connect: vi.fn(),
      start: vi.fn(),
      stop: vi.fn(),
    };

    mockGain = {
      gain: {
        setValueAtTime: vi.fn(),
        exponentialRampToValueAtTime: vi.fn(),
      },
      connect: vi.fn(),
    };

    mockAudioContext = {
      currentTime: 10,
      state: 'running',
      destination: {},
      createOscillator: vi.fn(() => ({ ...mockOscillator })),
      createGain: vi.fn(() => ({ ...mockGain })),
      resume: vi.fn(),
    };

    soundEffects.audioCtx = mockAudioContext;
  });

  it('plays chaching sound effect', () => {
    soundEffects.playChaching();
    expect(mockAudioContext.createOscillator).toHaveBeenCalled();
    expect(mockAudioContext.createGain).toHaveBeenCalled();
  });

  it('plays coins sound effect', () => {
    soundEffects.playCoins();
    expect(mockAudioContext.createOscillator).toHaveBeenCalled();
    expect(mockAudioContext.createGain).toHaveBeenCalled();
  });

  it('plays bell sound effect', () => {
    soundEffects.playBell();
    expect(mockAudioContext.createOscillator).toHaveBeenCalled();
  });

  it('plays level up sound effect', () => {
    soundEffects.playLevelUp();
    expect(mockAudioContext.createOscillator).toHaveBeenCalled();
  });

  it('plays fanfare sound effect', () => {
    soundEffects.playFanfare();
    expect(mockAudioContext.createOscillator).toHaveBeenCalled();
  });

  it('dispatches appropriate sound based on code', () => {
    const playCoinsSpy = vi.spyOn(soundEffects, 'playCoins');
    const playBellSpy = vi.spyOn(soundEffects, 'playBell');
    const playLevelUpSpy = vi.spyOn(soundEffects, 'playLevelUp');
    const playFanfareSpy = vi.spyOn(soundEffects, 'playFanfare');
    const playChachingSpy = vi.spyOn(soundEffects, 'playChaching');

    soundEffects.playSoundByCode('coins');
    expect(playCoinsSpy).toHaveBeenCalled();

    soundEffects.playSoundByCode('bell');
    expect(playBellSpy).toHaveBeenCalled();

    soundEffects.playSoundByCode('level_up');
    expect(playLevelUpSpy).toHaveBeenCalled();

    soundEffects.playSoundByCode('fanfare');
    expect(playFanfareSpy).toHaveBeenCalled();

    soundEffects.playSoundByCode('chaching');
    expect(playChachingSpy).toHaveBeenCalled();
  });
});
