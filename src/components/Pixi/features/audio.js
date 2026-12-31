// 音频管理扩展：基于 @pixi/sound 的 BGM / 音效播放、分组音量、静音与手势解锁
export const name = 'audio';

const clamp = (value, min, max) => Math.min(Math.max(value, min), max);

export const create = (runtime, options = {}) => {
  const soundModule = runtime.getSound();
  const lib = soundModule?.sound || soundModule?.SoundLibrary || soundModule || null;
  const container = runtime.container;
  const groups = new Map(Object.entries(options.groupVolumes || {}));
  let masterVolume = Number.isFinite(options.volume) ? clamp(options.volume, 0, 1) : 1;
  let muted = Boolean(options.muted);
  let currentBgm = null;
  let currentBgmOptions = {};
  let unlocked = false;
  let unlockListenersAttached = false;

  const getGroupVolume = group => (group && groups.has(group) ? groups.get(group) : 1);

  const getEffectiveVolume = (volume = 1, group) => clamp((Number.isFinite(volume) ? volume : 1) * getGroupVolume(group) * masterVolume, 0, 1);

  const applyMasterVolume = () => {
    if (!lib) {
      return;
    }
    try {
      if (typeof lib.volumeAll === 'number' && 'volumeAll' in lib) {
        lib.volumeAll = masterVolume;
      }
    } catch (error) {
      // 忽略库实现差异
    }
  };

  const applyMute = () => {
    if (!lib) {
      return;
    }
    try {
      if (muted && typeof lib.muteAll === 'function') {
        lib.muteAll();
      } else if (!muted && typeof lib.unmuteAll === 'function') {
        lib.unmuteAll();
      }
    } catch (error) {
      // 忽略库实现差异
    }
  };

  const unlock = () => {
    if (unlocked) {
      return true;
    }
    unlocked = true;
    try {
      const context = soundModule?.context || lib?.context;
      const audioContext = context?.audioContext || context?._webAudioContext;
      if (audioContext && typeof audioContext.resume === 'function') {
        audioContext.resume();
      }
      if (typeof lib?.resumeAll === 'function') {
        // 保持已暂停的音频状态，不强制恢复
      }
    } catch (error) {
      // 忽略音频上下文解锁异常
    }
    detachUnlockListeners();
    return true;
  };

  const handleUserGesture = () => {
    unlock();
  };

  const attachUnlockListeners = () => {
    if (unlockListenersAttached || typeof window === 'undefined') {
      return;
    }
    unlockListenersAttached = true;
    ['pointerdown', 'keydown', 'touchstart'].forEach(type => {
      window.addEventListener(type, handleUserGesture, { passive: true });
    });
  };

  const detachUnlockListeners = () => {
    if (!unlockListenersAttached || typeof window === 'undefined') {
      return;
    }
    unlockListenersAttached = false;
    ['pointerdown', 'keydown', 'touchstart'].forEach(type => {
      window.removeEventListener(type, handleUserGesture);
    });
  };

  if (options.autoUnlock !== false) {
    attachUnlockListeners();
  }

  const play = (alias, playOptions = {}) => {
    if (!lib || typeof lib.play !== 'function') {
      return null;
    }
    if (options.autoUnlock !== false) {
      unlock();
    }
    const { group, volume, ...rest } = playOptions;
    const effectiveVolume = getEffectiveVolume(volume ?? 1, group);
    try {
      return lib.play(alias, Object.assign({}, rest, { volume: effectiveVolume }));
    } catch (error) {
      console.error(`[Pixi] 播放音频 ${String(alias)} 失败`, error);
      return null;
    }
  };

  const stop = alias => {
    if (!lib || typeof lib.stop !== 'function') {
      return;
    }
    try {
      lib.stop(alias);
    } catch (error) {
      // 忽略停止异常
    }
  };

  const stopAll = () => {
    if (!lib || typeof lib.stopAll !== 'function') {
      return;
    }
    try {
      lib.stopAll();
    } catch (error) {
      // 忽略停止异常
    }
    currentBgm = null;
  };

  const pause = alias => {
    try {
      lib?.pause?.(alias);
    } catch (error) {
      // 忽略暂停异常
    }
  };

  const resume = alias => {
    try {
      lib?.resume?.(alias);
    } catch (error) {
      // 忽略恢复异常
    }
  };

  const pauseAll = () => {
    try {
      lib?.pauseAll?.();
    } catch (error) {
      // 忽略暂停异常
    }
  };

  const resumeAll = () => {
    try {
      lib?.resumeAll?.();
    } catch (error) {
      // 忽略恢复异常
    }
  };

  const playSfx = (alias, sfxOptions = {}) => play(alias, Object.assign({ single: false }, sfxOptions));

  const bgm = (alias, bgmOptions = {}) => {
    if (currentBgm === alias) {
      return null;
    }
    if (currentBgm) {
      stop(currentBgm);
    }
    currentBgm = alias;
    currentBgmOptions = bgmOptions;
    return play(alias, Object.assign({ loop: true, single: true }, bgmOptions));
  };

  const stopBgm = () => {
    if (!currentBgm) {
      return;
    }
    stop(currentBgm);
    currentBgm = null;
    currentBgmOptions = {};
  };

  const setMasterVolume = value => {
    if (!Number.isFinite(value)) {
      return masterVolume;
    }
    masterVolume = clamp(value, 0, 1);
    applyMasterVolume();
    return masterVolume;
  };

  const setMuted = nextMuted => {
    muted = Boolean(nextMuted);
    applyMute();
    return muted;
  };

  const setGroupVolume = (group, value) => {
    if (!group || !Number.isFinite(value)) {
      return;
    }
    groups.set(group, clamp(value, 0, 1));
    if (currentBgm && currentBgmOptions.group === group && typeof lib?.volume === 'function') {
      try {
        lib.volume(currentBgm, getEffectiveVolume(currentBgmOptions.volume ?? 1, group));
      } catch (error) {
        // 忽略音量设置异常
      }
    }
  };

  applyMasterVolume();
  applyMute();

  if (options.bgm) {
    bgm(options.bgm, options.bgmOptions || {});
  }

  return {
    play,
    playSfx,
    stop,
    stopAll,
    pause,
    resume,
    pauseAll,
    resumeAll,
    bgm,
    stopBgm,
    getBgm: () => currentBgm,
    setMasterVolume,
    getMasterVolume: () => masterVolume,
    setMuted,
    isMuted: () => muted,
    toggleMute: () => setMuted(!muted),
    setGroupVolume,
    getGroupVolume,
    unlock,
    isUnlocked: () => unlocked,
    destroy() {
      detachUnlockListeners();
      stopAll();
    }
  };
};
