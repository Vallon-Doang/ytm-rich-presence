(() => {
  'use strict';

  const ATTRIBUTE = 'data-ytm-rich-presence';
  const REFRESH_MS = 1000;
  let lastSerialized = null;

  function chooseArtwork(artwork) {
    if (!Array.isArray(artwork)) return null;

    let selected = null;
    let selectedArea = -1;
    for (const item of artwork) {
      if (!item || typeof item.src !== 'string') continue;
      const match = typeof item.sizes === 'string' && item.sizes.match(/^(\d+)x(\d+)$/);
      const area = match ? Number(match[1]) * Number(match[2]) : 0;
      if (area >= selectedArea) {
        selected = item.src;
        selectedArea = area;
      }
    }
    return selected;
  }

  function playerBarText(selector) {
    const bar = document.querySelector('ytmusic-player-bar');
    if (!bar) return '';
    const root = bar.shadowRoot || bar;
    const element = root.querySelector(selector);
    return element ? (element.textContent || element.getAttribute('title') || '').trim() : '';
  }

  function readDomMetadata() {
    const title = playerBarText('.title, yt-formatted-string.title, .middle-controls .title');
    const bar = document.querySelector('ytmusic-player-bar');
    const root = bar ? (bar.shadowRoot || bar) : null;
    const bylineElement = root && root.querySelector('.byline, yt-formatted-string.byline, .middle-controls .byline');
    const byline = bylineElement ? (bylineElement.textContent || '').trim() : '';
    const links = bylineElement ? Array.from(bylineElement.querySelectorAll('a')) : [];

    let artist = '';
    let album = null;
    if (links.length > 0) {
      artist = (links[0].textContent || '').trim();
      if (links.length > 1) album = (links[1].textContent || '').trim() || null;
    }
    if (!artist && byline) {
      const pieces = byline.split('•').map((part) => part.trim()).filter(Boolean);
      artist = pieces[0] || '';
      album = album || pieces[1] || null;
    }

    const image = root && root.querySelector('.thumbnail-image-wrapper img, img.image, #thumbnail img');
    return {
      title,
      artist,
      album,
      artwork: image && image.src ? image.src : null
    };
  }

  function findPlayerMedia() {
    const direct = document.querySelector('video.html5-main-video') ||
      document.querySelector('video') ||
      document.querySelector('audio.video-stream') ||
      document.querySelector('audio');
    if (direct) return direct;

    const containers = [
      document.getElementById('movie_player'),
      document.querySelector('ytmusic-player'),
      document.querySelector('#player'),
      document.querySelector('ytmusic-player-bar')
    ].filter(Boolean);

    for (const container of containers) {
      const root = container.shadowRoot || container;
      const media = root.querySelector('video.html5-main-video') ||
        root.querySelector('video') ||
        root.querySelector('audio.video-stream') ||
        root.querySelector('audio');
      if (media) return media;
    }
    return null;
  }

  function readMetadata() {
    let session = null;
    try {
      session = navigator.mediaSession || null;
    } catch (_error) {
      // Fall back to the player bar when Media Session isn't exposed.
    }
    const metadata = session && session.metadata;
    const dom = readDomMetadata();

    const title = metadata && typeof metadata.title === 'string' ? metadata.title.trim() : '';
    const artist = metadata && typeof metadata.artist === 'string' ? metadata.artist.trim() : '';
    const album = metadata && typeof metadata.album === 'string' ? metadata.album.trim() : '';
    const media = findPlayerMedia();
    const currentTime = media && Number.isFinite(media.currentTime) ? Math.max(0, media.currentTime) : null;
    const duration = media && Number.isFinite(media.duration) && media.duration > 0 ? media.duration : 0;
    const snapshot = {
      title: title || dom.title,
      artist: artist || dom.artist,
      album: album || dom.album || null,
      artwork: chooseArtwork(metadata && metadata.artwork) || dom.artwork || null,
      playbackState: session && session.playbackState ? session.playbackState : null,
      currentTime,
      duration,
      hasPosition: currentTime !== null && (media.readyState > 0 || currentTime > 0),
      isPlaying: media
        ? !media.paused && !media.ended
        : Boolean(session && session.playbackState === 'playing'),
      isEnded: Boolean(media && media.ended)
    };

    if (!snapshot.title || !snapshot.artist) return null;
    return snapshot;
  }

  function publish() {
    const root = document.documentElement;
    if (!root) return;

    const snapshot = readMetadata();
    if (!snapshot) {
      if (lastSerialized !== null) {
        root.removeAttribute(ATTRIBUTE);
        lastSerialized = null;
      }
      return;
    }

    const serialized = JSON.stringify(snapshot);
    if (serialized !== lastSerialized) {
      root.setAttribute(ATTRIBUTE, serialized);
      lastSerialized = serialized;
    }
  }

  publish();
  window.setInterval(publish, REFRESH_MS);
})();
