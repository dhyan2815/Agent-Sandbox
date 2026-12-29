#!/usr/bin/env node
// Start (or find) the visual companion for one design session.
//   node companion.mjs <session-dir>      e.g. <project>/.superpowers/brainstorm/settings-1227
// Runs the superpowers plugin's server.cjs directly: its start-server.sh breaks on paths with an apostrophe or a space
// under Git Bash. Prints the URL, or says that no companion is available so the caller can use the built file instead.
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, openSync, readdirSync, readFileSync, rmSync, statSync } from 'node:fs';
import { homedir } from 'node:os';
import { join, resolve } from 'node:path';

const arg = process.argv[2];
if (!arg) { console.error('usage: companion.mjs <session-dir>'); process.exit(2); }
const session = resolve(arg);
const state = join(session, 'state');
const infoFile = join(state, 'server-info');
const stopped = join(state, 'server-stopped');
const readInfo = () => { try { return JSON.parse(readFileSync(infoFile, 'utf8').trim().split('\n').pop()); } catch { return null; } };
// Any HTTP answer counts, even 403: it means the port is served.
const alive = async (url) => { try { await fetch(url, { signal: AbortSignal.timeout(1500) }); return true; } catch { return false; } };

for (const d of ['content', 'state', 'src']) mkdirSync(join(session, d), { recursive: true });
if (spawnSync('git', ['check-ignore', '-q', session], { cwd: session }).status === 1) {
  console.warn(`WARNING: ${session} is not git-ignored. Add .superpowers/ to .gitignore before committing anything.`);
}

const old = readInfo();
if (old && !existsSync(stopped) && await alive(old.url)) {
  console.log(`already running\n${old.url}`);
  process.exit(0);
}

const server = process.env.COMPANION_SERVER || findServer();
if (!server) {
  console.log('NO COMPANION: the superpowers plugin is not installed here. Show the built HTML file itself (see SKILL.md, "Deliver").');
  process.exit(3);
}
rmSync(infoFile, { force: true });
rmSync(stopped, { force: true });
const log = openSync(join(state, 'server.log'), 'a');
spawn(process.execPath, [server], {
  detached: true, windowsHide: true, stdio: ['ignore', log, log],
  // Port and key live in the session, so a restart keeps the same URL and other sessions are left alone.
  env: { ...process.env, BRAINSTORM_DIR: session, BRAINSTORM_PORT_FILE: join(state, 'port'), BRAINSTORM_TOKEN_FILE: join(state, 'token'), BRAINSTORM_OPEN: '1' },
}).unref();

for (let i = 0; i < 40; i++) {
  await new Promise((r) => setTimeout(r, 250));
  const now = readInfo();
  if (now && await alive(now.url)) { console.log(`started\n${now.url}`); process.exit(0); }
}
console.error(`The companion did not start. See ${join(state, 'server.log')}`);
process.exit(1);

/** Newest server.cjs of an installed superpowers plugin. */
function findServer() {
  const cache = join(process.env.CLAUDE_CONFIG_DIR || join(homedir(), '.claude'), 'plugins', 'cache');
  const dirs = (p) => { try { return readdirSync(p).map((n) => join(p, n)); } catch { return []; } };
  return dirs(cache).map((m) => join(m, 'superpowers')).flatMap(dirs)
    .map((v) => join(v, 'skills', 'brainstorming', 'scripts', 'server.cjs')).filter(existsSync)
    .sort((a, b) => statSync(b).mtimeMs - statSync(a).mtimeMs)[0];
}
