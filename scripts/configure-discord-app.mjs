import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import readline from 'node:readline/promises';
import { stdin as input, stdout as output } from 'node:process';

const rl = readline.createInterface({ input, output });
try {
  const applicationId = (await rl.question('Optional personal Discord Application ID override: ')).trim();
  if (!/^\d{17,22}$/.test(applicationId)) {
    throw new Error('Expected a 17–22 digit Discord Application ID (not a bot token).');
  }

  const configDir = path.join(os.homedir(), '.config', 'ytm-rich-presence');
  const configPath = path.join(configDir, 'config.json');
  await fs.mkdir(configDir, { recursive: true, mode: 0o700 });
  await fs.writeFile(configPath, `${JSON.stringify({ applicationId }, null, 2)}\n`, { mode: 0o600 });
  await fs.chmod(configPath, 0o600);
  console.log(`Saved Discord Application ID to ${configPath}`);
} finally {
  rl.close();
}
