'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { createDiscordActivity, validateActivityInput, applyDiscordActivity } = require('../native-host/activity');

test('playing activity sets both timestamps for Discord native progress bar', () => {
  const now = 1_700_000_000_000;
  const activity = createDiscordActivity({
    title: 'Track',
    artist: 'Artist',
    album: 'Album',
    artwork: 'https://example.com/cover.jpg',
    isPlaying: true,
    currentTime: 25,
    duration: 100,
    hasPosition: true
  }, now);

  assert.equal(activity.details, 'Track');
  assert.equal(activity.state, 'Artist');
  assert.equal(activity.statusDisplayType, 1);
  assert.equal(activity.largeImageText, 'Album');
  assert.equal(activity.largeImageKey, 'https://example.com/cover.jpg');
  assert.equal(activity.startTimestamp, now - 25_000);
  assert.equal(activity.endTimestamp, now + 75_000);
});

test('paused activity is not composed as a presence', () => {
  const activity = createDiscordActivity({
    title: 'Track', artist: 'Artist', isPlaying: false, currentTime: 25, duration: 100
  });
  assert.equal(activity, null);
});

test('playing activity without a known player position does not invent a track clock', () => {
  const activity = createDiscordActivity({
    title: 'Track', artist: 'Artist', isPlaying: true, currentTime: 0, duration: 0, hasPosition: false
  });
  assert.equal(activity.state, 'Artist');
  assert.equal('startTimestamp' in activity, false);
  assert.equal('endTimestamp' in activity, false);
});

test('clearing presence calls the explicit RPC clear method, not an empty activity', async () => {
  const calls = [];
  const user = {
    clearActivity: async () => calls.push('clear'),
    setActivity: async (activity) => calls.push(activity)
  };

  await applyDiscordActivity(user, null);
  assert.deepEqual(calls, ['clear']);
});

test('paused playback clears presence immediately', async () => {
  const calls = [];
  const user = {
    clearActivity: async () => calls.push('clear'),
    setActivity: async (activity) => calls.push(activity)
  };

  await applyDiscordActivity(user, { title: 'Track', artist: 'Artist', isPlaying: false });
  assert.deepEqual(calls, ['clear']);
});

test('invalid metadata is rejected and non-HTTPS artwork is ignored', () => {
  assert.equal(validateActivityInput({ title: ' ', artist: 'Artist' }), null);
  const activity = createDiscordActivity({
    title: 'Track', artist: 'Artist', artwork: 'javascript:alert(1)', isPlaying: true
  });
  assert.equal('largeImageKey' in activity, false);
});
