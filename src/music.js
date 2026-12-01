const preferenceKey = 'everafter-music';

function musicEnabled() {
  for (const name of ['localStorage', 'sessionStorage']) {
    try {
      const value = window[name].getItem(preferenceKey);
      if (value === 'on' || value === 'off') return value === 'on';
    } catch {}
  }
  return true;
}

export function startMusic(source, controls, render, notifyUnavailable) {
  const audio = new Audio();
  audio.loop = true;
  let enabled = musicEnabled();
  let unavailable = !source;
  let pending = false;
  let playing = false;
  let fadeFrame = 0;
  const targetVolume = .55;

  function update() {
    for (const control of controls) render(control, {enabled, playing, unavailable});
  }

  function setVolume(value) {
    try { audio.volume = value; } catch {}
  }

  function fadeIn() {
    cancelAnimationFrame(fadeFrame);
    if (document.hidden || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setVolume(targetVolume);
      return;
    }
    const from = audio.volume;
    const start = performance.now();
    function step(now) {
      const progress = Math.max(0, Math.min(1, (now - start) / 1200));
      setVolume(from + (targetVolume - from) * progress);
      if (progress < 1) fadeFrame = requestAnimationFrame(step);
    }
    fadeFrame = requestAnimationFrame(step);
  }

  function retry(event) {
    if (!event.isTrusted || event.target?.closest?.('[data-music]')) return;
    if (event.type === 'keydown' && (event.repeat || event.ctrlKey || event.altKey || event.metaKey ||
        (event.key.length !== 1 && event.key !== 'Enter'))) return;
    void play();
  }

  function watchGesture(watch) {
    for (const type of ['click', 'touchend', 'keydown']) {
      if (watch) document.addEventListener(type, retry, {capture: true, passive: true});
      else document.removeEventListener(type, retry, true);
    }
  }

  function fail(report) {
    unavailable = true;
    playing = false;
    watchGesture(false);
    update();
    if (report) notifyUnavailable();
  }

  async function play(report = false) {
    if (!enabled || unavailable || pending || !audio.paused) return;
    pending = true;
    setVolume(.1);
    try {
      // Invoke play before yielding, while the trusted gesture still grants activation.
      const playback = audio.play();
      await playback;
      if (!enabled) return;
      playing = !audio.paused;
      watchGesture(false);
      update();
      if (playing) fadeIn();
    } catch (error) {
      if (!enabled) return;
      if (error.name === 'NotAllowedError' || error.name === 'AbortError') {
        if (!unavailable) watchGesture(true);
      } else {
        fail(report);
      }
    } finally {
      pending = false;
    }
  }

  audio.addEventListener('playing', () => { playing = enabled && !audio.paused; update(); });
  audio.addEventListener('pause', () => { playing = false; update(); });
  audio.addEventListener('waiting', () => { playing = false; update(); });
  audio.addEventListener('error', () => fail(false));
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && playing) {
      cancelAnimationFrame(fadeFrame);
      setVolume(targetVolume);
    }
  });

  for (const control of controls) {
    control.addEventListener('click', () => {
      if (unavailable) {
        notifyUnavailable();
        return;
      }
      enabled = !enabled;
      for (const name of ['localStorage', 'sessionStorage']) {
        try { window[name].setItem(preferenceKey, enabled ? 'on' : 'off'); } catch {}
      }
      if (enabled) {
        watchGesture(true);
        void play(true);
      } else {
        watchGesture(false);
        cancelAnimationFrame(fadeFrame);
        audio.pause();
        playing = false;
      }
      update();
    });
  }

  update();
  if (source) {
    audio.preload = enabled ? 'auto' : 'metadata';
    audio.src = source;
    if (enabled) {
      watchGesture(true);
      void play();
    }
  }
}
