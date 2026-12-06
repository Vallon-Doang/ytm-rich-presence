import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const extensionId = 'ytm-rich-presence@local.invalid';
const hostName = 'com.ytmrichpresence.native';
const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const launcher = path.join(projectRoot, 'native-host', 'launcher.sh');
const hostDir = path.join(os.homedir(), '.mozilla', 'native-messaging-hosts');
const manifestPath = path.join(hostDir, `${hostName}.json`);

await fs.access(launcher);
await fs.chmod(launcher, 0o755);
await fs.mkdir(hostDir, { recursive: true });
const manifest = {
  name: hostName,
  description: 'YTM Rich Presence Discord native helper',
  path: launcher,
  type: 'stdio',
  allowed_extensions: [extensionId]
};
await fs.writeFile(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`, { mode: 0o600 });
console.log(`Installed Firefox native-messaging manifest: ${manifestPath}`);
console.log(`Launcher: ${launcher}`);
console.log(`Allowed add-on ID: ${extensionId}`);
console.log('Restart Firefox before testing. Rerun this script if you move the project checkout.');
