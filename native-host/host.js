'use strict';

const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const RPC = require('@xhayper/discord-rpc');
const { MessageDecoder, encodeMessage } = require('./protocol');
const { applyDiscordActivity, validateActivityInput } = require('./activity');

const CONFIG_PATH = path.join(os.homedir(), '.config', 'ytm-rich-presence', 'config.json');
const SHARED_APPLICATION_ID = '1579024887694237861';
const RPC_RETRY_MS = 5000;

let client = null;
let rpcReady = false;
let connecting = false;
let retryTimer = null;
let currentInput = null;
let shuttingDown = false;

function send(message) {
  try {
    process.stdout.write(encodeMessage(message));
  } catch (error) {
    console.error('[native-host] Unable to send message:', error.message);
  }
}

function readClientId() {
  let id = SHARED_APPLICATION_ID;
  try {
    const config = JSON.parse(fs.readFileSync(CONFIG_PATH, 'utf8'));
    if (config.applicationId) id = String(config.applicationId).trim();
  } catch (error) {
    if (error.code !== 'ENOENT') {
      throw new Error(`Could not read Discord Application ID from ${CONFIG_PATH}: ${error.message}`);
    }
  }
  if (!/^\d{17,22}$/.test(id)) throw new Error('Discord Application ID must contain 17–22 digits');
  return id;
}

async function updateDiscordActivity() {
  if (!rpcReady || !client || !client.user || typeof client.user.setActivity !== 'function') return;
  try {
    await applyDiscordActivity(client.user, currentInput);
  } catch (error) {
    console.error('[native-host] Discord activity update failed:', error.message);
    send({ type: 'HOST_ERROR', message: `Discord activity update failed: ${error.message}` });
  }
}

function setActivity(input) {
  const valid = validateActivityInput(input);
  if (!valid) {
    send({ type: 'HOST_ERROR', message: 'Received invalid activity data; expected a title and artist.' });
    return;
  }
  if (!valid.isPlaying) {
    clearActivity();
    return;
  }

  currentInput = valid;
  updateDiscordActivity();
}

function clearActivity() {
  currentInput = null;
  updateDiscordActivity();
}

function scheduleReconnect() {
  if (shuttingDown || retryTimer !== null) return;
  retryTimer = setTimeout(() => {
    retryTimer = null;
    connectToDiscord();
  }, RPC_RETRY_MS);
}

function disposeClient() {
  const oldClient = client;
  client = null;
  rpcReady = false;
  if (oldClient && typeof oldClient.destroy === 'function') {
    Promise.resolve(oldClient.destroy()).catch(() => {});
  }
}

async function connectToDiscord() {
  if (shuttingDown || connecting || rpcReady) return;
  connecting = true;
  let clientId;
  try {
    clientId = readClientId();
  } catch (error) {
    connecting = false;
    console.error('[native-host]', error.message);
    send({ type: 'HOST_ERROR', message: error.message });
    scheduleReconnect();
    return;
  }

  disposeClient();
  const nextClient = new RPC.Client({ clientId });
  client = nextClient;

  nextClient.on('ready', () => {
    if (client !== nextClient || shuttingDown) return;
    connecting = false;
    rpcReady = true;
    send({ type: 'RPC_STATUS', status: 'connected' });
    updateDiscordActivity();
  });

  nextClient.on('error', (error) => {
    if (client !== nextClient) return;
    console.error('[native-host] Discord RPC error:', error.message);
    connecting = false;
    rpcReady = false;
    send({ type: 'RPC_STATUS', status: 'disconnected', message: error.message });
    disposeClient();
    scheduleReconnect();
  });

  nextClient.on('disconnected', () => {
    if (client !== nextClient) return;
    connecting = false;
    rpcReady = false;
    send({ type: 'RPC_STATUS', status: 'disconnected' });
    disposeClient();
    scheduleReconnect();
  });

  try {
    await nextClient.login({ clientId, timeout: 15000 });
  } catch (error) {
    if (client === nextClient) {
      console.error('[native-host] Could not connect to Discord:', error.message);
      connecting = false;
      rpcReady = false;
      send({ type: 'RPC_STATUS', status: 'disconnected', message: error.message });
      disposeClient();
      scheduleReconnect();
    }
  }
}

function handleMessage(message) {
  if (!message || typeof message !== 'object') return;
  if (message.type === 'SET_ACTIVITY') {
    setActivity(message.activity);
  } else if (message.type === 'CLEAR_ACTIVITY') {
    clearActivity();
  } else if (message.type === 'INIT') {
    connectToDiscord();
  } else {
    send({ type: 'HOST_ERROR', message: `Unknown native message type: ${String(message.type)}` });
  }
}

async function shutdown() {
  if (shuttingDown) return;
  shuttingDown = true;
  if (retryTimer !== null) clearTimeout(retryTimer);
  retryTimer = null;
  currentInput = null;
  await updateDiscordActivity();
  disposeClient();
  process.exit(0);
}

try {
  const clientId = readClientId();
  send({ type: 'NATIVE_HOST_STARTED' });
  const decoder = new MessageDecoder(handleMessage);
  process.stdin.on('data', (chunk) => {
    try {
      decoder.push(chunk);
    } catch (error) {
      send({ type: 'HOST_ERROR', message: error.message });
      console.error('[native-host] Incoming message error:', error.message);
    }
  });
  process.stdin.on('end', shutdown);
  process.stdin.on('error', (error) => {
    console.error('[native-host] stdin error:', error.message);
    shutdown();
  });
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
  connectToDiscord();
} catch (error) {
  send({ type: 'HOST_ERROR', message: error.message });
  console.error('[native-host]', error.message);
  process.exitCode = 1;
}
