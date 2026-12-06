'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { encodeMessage, MessageDecoder } = require('../native-host/protocol');

test('native message encoding uses a four-byte little-endian JSON length', () => {
  const encoded = encodeMessage({ type: 'PING' });
  const length = encoded.readUInt32LE(0);
  assert.equal(length, encoded.length - 4);
  assert.deepEqual(JSON.parse(encoded.toString('utf8', 4)), { type: 'PING' });
});

test('native decoder handles fragmented and back-to-back messages', () => {
  const received = [];
  const decoder = new MessageDecoder((message) => received.push(message));
  const first = encodeMessage({ n: 1 });
  const second = encodeMessage({ n: 2 });
  decoder.push(first.subarray(0, 3));
  decoder.push(Buffer.concat([first.subarray(3), second]));
  assert.deepEqual(received, [{ n: 1 }, { n: 2 }]);
});
