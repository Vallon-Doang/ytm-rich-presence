(() => {
  'use strict';

  const ATTRIBUTE = 'data-ytm-rich-presence';
  const POLL_MS = 1000;
  let lastSentKey = null;
  let lastSentDuration = null;
  let lastPlayingTime = null;
  let lastPlayingWallTime = null;
  let hadTrack = false;

  function resetTrackState() {
    lastSentKey = null;
    lastSentDuration = null;
    lastPlayingTime = null;
    lastPlayingWallTime = null;
    hadTrack = false;
  }

  function readSnapshot() {
    const root = document.documentElement;
    if (!root) return null;
    const raw = root.getAttribute(ATTRIBUTE);
    if (!raw || raw.length > 12000) return null;

    try {
      const value = JSON.parse(raw);
      if (!value || typeof value.title !== 'string' || typeof value.artist !== 'string') return null;
      const title = value.title.trim();
      const artist = value.artist.trim();
      if (!title || !artist) return null;
      return {
        title: title.slice(0, 256),
        artist: artist.slice(0, 256),
        album: typeof value.album === 'string' ? value.album.trim().slice(0, 256) : null,
        artwork: typeof value.artwork === 'string' ? value.artwork.slice(0, 2048) : null,
        playbackState: value.playbackState,
        currentTime: Number.isFinite(value.currentTime) ? Math.max(0, value.currentTime) : null,
        duration: Number.isFinite(value.duration) ? Math.max(0, value.duration) : 0,
        hasPosition: value.hasPosition === true,
        isPlaying: typeof value.isPlaying === 'boolean' ? value.isPlaying : null,
        isEnded: value.isEnded === true
      };
    } catch (_error) {
      return null;
    }
  }

  function currentVideo() {
    return document.querySelector('video.html5-main-video') || document.querySelector('video');
  }

  function sendMessage(message) {
    try {
      browser.runtime.sendMessage(message).catch((error) => {
        console.debug('[YTM Rich Presence] Could not send extension message:', error.message);
      });
    } catch (error) {
      console.debug('[YTM Rich Presence] Extension context is unavailable:', error.message);
    }
  }

  function poll() {
    const metadata = readSnapshot();
    if (!metadata) {
      if (hadTrack) {
        resetTrackState();
        sendMessage({ type: 'CLEAR_ACTIVITY' });
      }
      return;
    }

    const video = currentVideo();
    if (metadata.isEnded || (video && video.ended)) {
      if (hadTrack) {
        resetTrackState();
        sendMessage({ type: 'CLEAR_ACTIVITY' });
      }
      return;
    }
    const currentTime = metadata.currentTime !== null
      ? metadata.currentTime
      : video && Number.isFinite(video.currentTime) ? Math.max(0, video.currentTime) : 0;
    const duration = metadata.duration > 0
      ? metadata.duration
      : video && Number.isFinite(video.duration) ? Math.max(0, video.duration) : 0;
    const isPlaying = metadata.isPlaying !== null
      ? metadata.isPlaying
      : video ? !video.paused && !video.ended : metadata.playbackState === 'playing';

    const activity = {
      title: metadata.title,
      artist: metadata.artist,
      album: metadata.album,
      artwork: metadata.artwork,
      isPlaying,
      currentTime,
      duration,
      hasPosition: metadata.hasPosition
    };

    if (!isPlaying) {
      if (hadTrack) {
        resetTrackState();
        sendMessage({ type: 'CLEAR_ACTIVITY' });
      }
      return;
    }

    const identity = JSON.stringify([
      activity.title,
      activity.artist,
      activity.album,
      activity.artwork,
      activity.isPlaying,
      activity.hasPosition
    ]);
    let shouldSend = identity !== lastSentKey;
    if (lastSentDuration === null || Math.abs(duration - lastSentDuration) > 1) shouldSend = true;

    if (isPlaying && lastPlayingTime !== null && lastPlayingWallTime !== null) {
      const expectedTime = lastPlayingTime + (Date.now() - lastPlayingWallTime) / 1000;
      if (Math.abs(currentTime - expectedTime) > 3.5) shouldSend = true;
    }
    if (!shouldSend) return;
    lastSentKey = identity;
    lastSentDuration = duration;
    hadTrack = true;
    lastPlayingTime = currentTime;
    lastPlayingWallTime = Date.now();
    sendMessage({ type: 'SET_ACTIVITY', activity });
  }

  poll();
  window.setInterval(poll, POLL_MS);
  document.addEventListener('visibilitychange', poll);
  window.addEventListener('pagehide', () => {
    if (hadTrack) sendMessage({ type: 'CLEAR_ACTIVITY' });
  }, { once: true });
})();
