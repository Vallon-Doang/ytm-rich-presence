import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

const hostName = 'com.ytmrichpresence.native';
const manifestPath = path.join(os.homedir(), '.mozilla', 'native-messaging-hosts', `${hostName}.json`);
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
