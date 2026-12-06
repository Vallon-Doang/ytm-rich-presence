'use strict';

const MAX_MESSAGE_BYTES = 1024 * 1024;

function encodeMessage(message) {
  const payload = Buffer.from(JSON.stringify(message), 'utf8');
  if (payload.length > MAX_MESSAGE_BYTES) {
    throw new Error(`Native message exceeds ${MAX_MESSAGE_BYTES} bytes`);
  }
  const header = Buffer.alloc(4);
  header.writeUInt32LE(payload.length, 0);
  return Buffer.concat([header, payload]);
}

class MessageDecoder {
  constructor(onMessage) {
    this.onMessage = onMessage;
    this.buffer = Buffer.alloc(0);
  }

  push(chunk) {
    this.buffer = Buffer.concat([this.buffer, chunk]);
    while (this.buffer.length >= 4) {
      const length = this.buffer.readUInt32LE(0);
      if (length > MAX_MESSAGE_BYTES) {
        throw new Error(`Incoming native message exceeds ${MAX_MESSAGE_BYTES} bytes`);
      }
      if (this.buffer.length < 4 + length) return;

      const json = this.buffer.toString('utf8', 4, 4 + length);
      this.buffer = this.buffer.subarray(4 + length);
      this.onMessage(JSON.parse(json));
    }
  }
}

module.exports = { MAX_MESSAGE_BYTES, encodeMessage, MessageDecoder };
