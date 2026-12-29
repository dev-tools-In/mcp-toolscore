import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { chmodSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

// The script of the action's only `run: |` step, without its indentation.
const action = readFileSync(new URL('../action.yml', import.meta.url), 'utf8').replaceAll('\r\n', '\n');
const script = action.split('      run: |\n')[1]!.replace(/^ {8}/gm, '');

function runAction(t: { after(fn: () => void): void }, exitCode: number) {
  const dir = mkdtempSync(join(tmpdir(), 'mcp-toolscore-action-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  writeFileSync(join(dir, 'script.sh'), script);
  writeFileSync(
    join(dir, 'npx'),
    `#!/bin/sh\nprintf '## MCP score: 64/100 (C)\\n\\n**5 tools · ~1,324 tokens** (estimated)\\n'\nexit ${exitCode}\n`,
  );
  chmodSync(join(dir, 'npx'), 0o755);
  // GitHub runs `shell: bash` steps with these flags.
  const r = spawnSync('bash', ['--noprofile', '--norc', '-c', 'PATH="$PWD:$PATH" exec bash --noprofile --norc -eo pipefail script.sh'], {
    cwd: dir,
    encoding: 'utf8',
    env: {
      ...process.env, IN_COMMAND: '', IN_URL: '', IN_FILE: 'tools.json', IN_MAX_TOKENS: '', IN_MIN_SCORE: '80',
      IN_FAIL_ON: 'error', IN_BADGE: '', IN_TIMEOUT: '30000', IN_VERSION: '0.0.0',
      GITHUB_STEP_SUMMARY: 'summary.md', GITHUB_OUTPUT: 'output.txt',
    },
  });
  const read = (f: string) => { try { return readFileSync(join(dir, f), 'utf8'); } catch { return ''; } };
  return { code: r.status, log: r.stdout + r.stderr, summary: read('summary.md'), output: read('output.txt') };
}

const skip = process.platform === 'win32' && !process.env.MSYSTEM ? 'needs Git Bash first on PATH' : false;

for (const exitCode of [0, 1]) {
  test(`the action writes its report and outputs when the CLI exits ${exitCode}`, { skip }, (t) => {
    const r = runAction(t, exitCode);
    assert.equal(r.code, exitCode, r.log);
    assert.match(r.summary, /MCP score: 64\/100/);
    assert.equal(r.output, 'score=64\ntokens=1324\n');
  });
}
