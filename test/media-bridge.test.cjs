'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');

test('page bridge reads the actual playback position from a player shadow root', () => {
  const script = fs.readFileSync(path.join(__dirname, '../extension/media-bridge.js'), 'utf8');
  const video = {
    currentTime: 123.5,
    duration: 255,
    readyState: 4,
    paused: false,
    ended: false
  };
  const container = {
    shadowRoot: {
      querySelector() {
        return video;
      }
    }
  };
  let snapshotAttribute = null;
  const document = {
    documentElement: {
      setAttribute(_name, value) {
        snapshotAttribute = value;
      },
      removeAttribute() {
        snapshotAttribute = null;
      }
    },
    querySelector() {
      return null;
    },
    getElementById(id) {
      return id === 'movie_player' ? container : null;
    }
  };
  const navigator = {
    mediaSession: {
      playbackState: 'playing',
      metadata: { title: 'Track', artist: 'Artist', album: 'Album', artwork: [] }
    }
  };
  const window = { setInterval() {} };

  vm.runInNewContext(script, { document, navigator, window });

  const snapshot = JSON.parse(snapshotAttribute);
  assert.equal(snapshot.currentTime, 123.5);
  assert.equal(snapshot.duration, 255);
  assert.equal(snapshot.hasPosition, true);
  assert.equal(snapshot.isPlaying, true);
});
