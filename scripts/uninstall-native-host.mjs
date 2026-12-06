import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

const hostName = 'com.ytmrichpresence.native';
const manifestPath = path.join(os.homedir(), '.mozilla', 'native-messaging-hosts', `${hostName}.json`);
const installDir = path.join(os.homedir(), '.local', 'share', 'ytm-rich-presence', 'native-host');
try {
  await fs.unlink(manifestPath);
  console.log(`Removed ${manifestPath}`);
} catch (error) {
  if (error.code === 'ENOENT') {
    console.log('Native host manifest was not installed.');
  } else {
    throw error;
  }
}
await fs.rm(installDir, { recursive: true, force: true });
console.log(`Removed native helper files from ${installDir}`);
