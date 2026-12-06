import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const extensionId = '{811f2c94-b035-469e-8b96-09fb2d87e004}';
const hostName = 'com.ytmrichpresence.native';
const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const sourceDir = path.join(projectRoot, 'native-host');
const installDir = path.join(os.homedir(), '.local', 'share', 'ytm-rich-presence', 'native-host');
const launcher = path.join(installDir, 'launcher.sh');
const hostDir = path.join(os.homedir(), '.mozilla', 'native-messaging-hosts');
const manifestPath = path.join(hostDir, `${hostName}.json`);

await fs.mkdir(installDir, { recursive: true });
for (const file of ['activity.js', 'host.js', 'launcher.sh', 'package.json', 'package-lock.json', 'protocol.js']) {
  await fs.copyFile(path.join(sourceDir, file), path.join(installDir, file));
}
await fs.chmod(launcher, 0o755);

const npmInstall = spawnSync('npm', ['ci', '--omit=dev'], { cwd: installDir, stdio: 'inherit' });
if (npmInstall.error) throw new Error(`Could not run npm ci: ${npmInstall.error.message}`);
if (npmInstall.status !== 0) throw new Error(`npm ci failed with exit code ${npmInstall.status}`);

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
console.log(`Helper installed to: ${installDir}`);
console.log(`Allowed add-on ID: ${extensionId}`);
console.log('Restart Firefox before testing. Rerun this script to update the helper.');
