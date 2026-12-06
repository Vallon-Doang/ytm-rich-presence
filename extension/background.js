'use strict';

const NATIVE_HOST = 'com.ytmrichpresence.native';
let nativePort = null;
let pendingActivity = null;
let reconnectTimer = null;
let idleDisconnectTimer = null;
let reconnectDelay = 1000;

function cancelTimer(timer) {
  if (timer !== null) clearTimeout(timer);
}

function isMusicPage(sender) {
  return Boolean(sender.url && sender.url.startsWith('https://music.youtube.com/'));
}

function sendToNative(message) {
  if (!nativePort) return false;
  try {
    nativePort.postMessage(message);
    return true;
  } catch (error) {
    console.warn('[YTM Rich Presence] Native host send failed:', error.message);
    return false;
  }
}

function scheduleReconnect() {
  if (reconnectTimer !== null || !pendingActivity) return;
  const delay = reconnectDelay;
  reconnectDelay = Math.min(reconnectDelay * 2, 30000);
  reconnectTimer = setTimeout(() => {
    reconnectTimer = null;
    connectToNativeHost();
  }, delay);
}

function connectToNativeHost() {
  if (nativePort || !pendingActivity) return;
  try {
    nativePort = browser.runtime.connectNative(NATIVE_HOST);
    nativePort.onMessage.addListener((message) => {
      if (message && message.type === 'RPC_STATUS') {
        console.info('[YTM Rich Presence] Discord RPC:', message.status);
      } else if (message && message.type === 'HOST_ERROR') {
        console.error('[YTM Rich Presence] Native helper:', message.message);
      }
    });
    nativePort.onDisconnect.addListener(() => {
      const error = browser.runtime.lastError;
      console.warn('[YTM Rich Presence] Native host disconnected:', error ? error.message : 'connection closed');
      nativePort = null;
      scheduleReconnect();
    });
    reconnectDelay = 1000;
    cancelTimer(idleDisconnectTimer);
    idleDisconnectTimer = null;
    sendToNative({ type: 'SET_ACTIVITY', activity: pendingActivity });
  } catch (error) {
    nativePort = null;
    console.error('[YTM Rich Presence] Could not connect to native host:', error.message);
    scheduleReconnect();
  }
}

browser.runtime.onMessage.addListener((message, sender) => {
  if (!message || !isMusicPage(sender)) return;

  if (message.type === 'SET_ACTIVITY' && message.activity && message.activity.isPlaying === true) {
    pendingActivity = message.activity;
    cancelTimer(idleDisconnectTimer);
    idleDisconnectTimer = null;
    if (!nativePort) {
      connectToNativeHost();
    } else {
      sendToNative({ type: 'SET_ACTIVITY', activity: pendingActivity });
    }
  } else if (message.type === 'CLEAR_ACTIVITY' || message.type === 'SET_ACTIVITY') {
    pendingActivity = null;
    cancelTimer(reconnectTimer);
    reconnectTimer = null;
    if (nativePort) {
      sendToNative({ type: 'CLEAR_ACTIVITY' });
      idleDisconnectTimer = setTimeout(() => {
        idleDisconnectTimer = null;
        if (nativePort && !pendingActivity) {
          nativePort.disconnect();
          nativePort = null;
        }
      }, 5000);
    }
  }
});
