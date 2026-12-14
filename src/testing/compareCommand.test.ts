/**
 * @file   src/testing/compareCommand.test.ts
 * @brief  The command `sk-compare`: a comparison, its complete removal, and what it starts (K140).
 *
 * Responsibility: a run makes a plain clone at the base ref (no worktree), builds and captures in
 *                 the clone and in the working tree, compares, says the folder and the changed
 *                 screens, and deletes the clone; a second run deletes the first, so one comparison
 *                 exists per game; a failed run deletes what it made; `--clean` deletes the folder
 *                 and the temporary clone, says each, and ends non-zero naming what it could not
 *                 delete; bad arguments get a sentence and the usage. The real command's shell and
 *                 git are tried on harmless commands, and a stop ends the processes it started. The
 *                 game's capture is a fake that writes two small pictures.
 * Depends on:     vitest, node:fs, node:os, node:path
 * Source:         new in the kit.
 */
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync as realRm,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { compareUsage, kitVersionOf, runCompare, type Deps } from './compareCommand.js';
import { realDeps, stopStarted } from './compareReal.js';
import type { Places } from './compareFolder.js';
import { encodePng } from './png.js';

// A deletion that fails for a folder called `stuck`.
vi.mock('node:fs', async (original) => {
  const fs = await original<typeof import('node:fs')>();
  return {
    ...fs,
    rmSync: (path: string, options: Parameters<typeof fs.rmSync>[1]) => {
      if (path.includes('stuck')) throw new Error('EBUSY: in use');
      fs.rmSync(path, options);
    },
  };
});

let base = '';
let places: Places;
let repo = '';
let said: string[] = [];
let calls: string[] = [];

const shot = (left: number): Buffer => {
  const data = new Uint8Array(100 * 60 * 4).fill(255);
  for (let y = 10; y < 30; y += 1) {
    for (let x = left; x < left + 30; x += 1) data.set([10, 30, 50, 255], (y * 100 + x) * 4);
  }
  return encodePng({ width: 100, height: 60, data });
};

// The fakes: git that makes the clone's folder, and a capture that writes two pictures, one of which
// moves between the sides.
function deps(over: Partial<Deps> = {}): Deps {
  return {
    places,
    say: (line) => said.push(line),
    git: (args, cwd) => {
      calls.push(`git ${args.join(' ')} @ ${cwd === repo ? 'repo' : 'clone'}`);
      if (args[0] === 'clone') mkdirSync(args.at(-1) ?? '', { recursive: true });
      // The base's checkout brings its own installed kit, which the capture then overlays.
      if (args[0] === 'checkout') baseKit(cwd);
      return args[0] === 'rev-parse' ? 'abc123\n' : '';
    },
    exec: (command, cwd, env) => {
      calls.push(`${command} @ ${cwd === repo ? 'repo' : 'clone'}`);
      const out = env['SK_COMPARE_OUT'] ?? '';
      if (command.startsWith('capture')) {
        mkdirSync(out, { recursive: true });
        writeFileSync(join(out, 'a__1920x950.png'), shot(10));
        writeFileSync(
          join(out, 'b__1920x950.png'),
          shot(env['SK_COMPARE_SIDE'] === 'old' ? 10 : 50),
        );
        const entry = (s: string) => ({ screen: s, size: '1920x950', file: `${s}__1920x950.png` });
        writeFileSync(join(out, 'captures.json'), JSON.stringify([entry('a'), entry('b')]));
      }
      return Promise.resolve(
        command === 'capture fails' && env['SK_COMPARE_SIDE'] === 'new' ? 1 : 0,
      );
    },
    ...over,
  };
}

const kit = (version: string): void => {
  const dir = join(repo, 'node_modules', '@seasonal', 'kit');
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, 'package.json'), JSON.stringify({ version }));
};

// An installed kit with a testing entry: the adoption's (a source of the overlay) and the base's.
const baseKit = (dir: string): void => {
  const testing = join(dir, 'node_modules', '@seasonal', 'kit', 'dist', 'testing');
  mkdirSync(testing, { recursive: true });
  writeFileSync(join(testing, 'index.js'), 'export {};\n');
  writeFileSync(join(dir, 'node_modules', '@seasonal', 'kit', 'package.json'), '{}');
};

beforeEach(() => {
  base = mkdtempSync(join(tmpdir(), 'sk-compare-cmd-'));
  places = { root: join(base, 'SeasonalCompare'), cloneRoot: join(base, 'Clone') };
  repo = join(base, 'game');
  mkdirSync(repo);
  const own = { game: 'cases', port: 5480, folder: join(base, 'cases') };
  writeFileSync(join(repo, 'package.json'), JSON.stringify({ seasonalKit: own }));
  baseKit(repo);
  kit('0.51.0');
  mkdirSync(join(repo, 'e2e'));
  writeFileSync(join(repo, 'e2e', 'capture.spec.ts'), 'the test');
  said = [];
  calls = [];
});

afterEach(() => {
  realRm(base, { recursive: true, force: true });
});

const args = (run: string, more: string[] = []): string[] => [
  '--game',
  'cases',
  '--run',
  run,
  '--repo',
  repo,
  // A run that names no spec needs a capture (since v0.58.0); a test's own --capture comes later.
  '--capture',
  join('e2e', 'capture.spec.ts'),
  ...more,
];

describe('a comparison', () => {
  it('clones the base without a worktree, builds and captures old then new, and says the folder and the changed screens', async () => {
    const code = await runCompare(args('capture ok', ['--build', 'build it']), deps());
    expect(code).toBe(0);
    const folder = join(places.root, 'cases', '0.51.0');
    expect(said).toContain(`Comparison folder: ${folder}`);
    expect(said).toContain('Changed screens: 1 (not comparable: 0, unchanged: 1)');
    expect(said).toContain('  b @ 1920x950');
    expect(said.join('\n')).toContain('Do not release before the owner has looked');
    expect(said).toContain('After the merge: sk-compare --clean cases');
    expect(calls).toEqual([
      'git rev-parse --verify origin/master^{commit} @ repo',
      `git clone --no-checkout --no-hardlinks ${repo} ${join(places.cloneRoot, 'cases')} @ repo`,
      'git fetch ' + repo + ' +refs/remotes/*:refs/remotes/source/* @ clone',
      'git checkout --detach abc123 @ clone',
      'build it @ clone',
      'capture ok @ clone',
      'build it @ repo',
      'capture ok @ repo',
    ]);
    expect(calls.join(' ')).not.toContain('worktree');
    expect(existsSync(join(folder, 'index.md'))).toBe(true);
    expect(existsSync(join(folder, 'changed', 'b__1920x950.png'))).toBe(true);
    // The clone is gone; the images stay until --clean.
    expect(existsSync(join(places.cloneRoot, 'cases'))).toBe(false);
  });

  it('takes --base for the old state, and runs without a build command', async () => {
    await runCompare(args('capture ok', ['--base', 'v0.50.1']), deps());
    expect(calls[0]).toBe('git rev-parse --verify v0.50.1^{commit} @ repo');
    expect(calls.filter((c) => c.startsWith('build'))).toEqual([]);
  });

  it('deletes the previous comparison of the game: one exists at a time', async () => {
    await runCompare(args('capture ok'), deps());
    kit('0.52.0');
    await runCompare(args('capture ok'), deps());
    expect(existsSync(join(places.root, 'cases', '0.51.0'))).toBe(false);
    expect(existsSync(join(places.root, 'cases', '0.52.0', 'index.md'))).toBe(true);
  });

  it('deletes what a failed run made, and says why', async () => {
    const code = await runCompare(args('capture fails'), deps());
    expect(code).toBe(1);
    expect(said.join('\n')).toContain('compare: capture (new) ended with 1');
    expect(existsSync(places.root)).toBe(false);
    expect(existsSync(places.cloneRoot)).toBe(false);
  });
});

describe('a first adoption', () => {
  it('copies the capture files into the base and gives it the adoption’s captureScreens', async () => {
    const entry = join('node_modules', '@seasonal', 'kit', 'dist', 'testing', 'index.js');
    mkdirSync(join(repo, 'node_modules', '@seasonal', 'kit', 'dist', 'testing'), {
      recursive: true,
    });
    writeFileSync(join(repo, entry), 'export const fresh = 1;\n');
    mkdirSync(join(repo, 'e2e'), { recursive: true });
    writeFileSync(join(repo, 'e2e', 'capture.spec.ts'), 'the test');
    writeFileSync(join(repo, 'playwright.config.ts'), 'the config');
    let seen: string[] = [];
    const inner = deps();
    const code = await runCompare(
      args('pnpm exec playwright test e2e/capture.spec.ts', [
        '--build',
        'build it',
        '--capture',
        'e2e/capture.spec.ts,playwright.config.ts',
      ]),
      {
        ...inner,
        exec: async (command, cwd, env) => {
          const clone = join(places.cloneRoot, 'cases');
          if (command === 'build it' && cwd === clone) {
            // The base's own install, as the build makes it.
            mkdirSync(join(clone, 'node_modules', '@seasonal', 'kit', 'dist', 'testing'), {
              recursive: true,
            });
            writeFileSync(join(clone, entry), 'export const old = 1;\n');
            writeFileSync(join(clone, 'node_modules', '@seasonal', 'kit', 'package.json'), '{}');
          }
          if (command.startsWith('pnpm') && cwd === clone) {
            seen = [
              existsSync(join(clone, 'e2e', 'capture.spec.ts')) ? 'spec' : 'no spec',
              existsSync(join(clone, 'playwright.config.ts')) ? 'config' : 'no config',
              readFileSync(join(clone, entry), 'utf8').trim(),
            ];
          }
          return inner.exec(command.startsWith('pnpm') ? 'capture ok' : command, cwd, env);
        },
      },
    );
    expect(code).toBe(0);
    expect(seen).toEqual([
      'spec',
      'config',
      "export * from '../../dist-compare/testing/index.js';",
    ]);
    expect(said).toContain(
      `copied into the base: ${join('e2e', 'capture.spec.ts')}, playwright.config.ts`,
    );
  });
});

describe('the base clone of a first adoption', () => {
  it('installs the base from its lockfile, and runs the adoption’s script where the base has none', async () => {
    const own = { game: 'cases', port: 5480, folder: join(base, 'cases') };
    writeFileSync(
      join(repo, 'package.json'),
      JSON.stringify({ scripts: { compare: 'capture ok from the script' }, seasonalKit: own }),
    );
    const inner = deps();
    const clone = join(places.cloneRoot, 'cases');
    const envs: Record<string, string>[] = [];
    const ran: string[] = [];
    const code = await runCompare(args('pnpm compare', ['--build', 'build it']), {
      ...inner,
      git: (a, cwd) => {
        // The base's checkout: a lockfile and a package.json without the script.
        if (a[0] === 'checkout') {
          writeFileSync(join(clone, 'pnpm-lock.yaml'), '');
          writeFileSync(join(clone, 'package.json'), JSON.stringify({ scripts: {} }));
        }
        return inner.git(a, cwd);
      },
      exec: (command, cwd, env) => {
        envs.push({ ...env });
        ran.push(command);
        return inner.exec(command.startsWith('pnpm compare') ? 'capture ok' : command, cwd, env);
      },
    });
    expect(code).toBe(0);
    expect(calls.filter((c) => c.endsWith('@ clone')).slice(-3)).toEqual([
      'pnpm install --frozen-lockfile --ignore-scripts @ clone',
      'build it @ clone',
      'capture ok from the script @ clone',
    ]);
    expect(said).toContain('the base has no such script: it runs capture ok from the script');
    // Only the base's run has its node_modules/.bin first on the PATH; the new side's is its own.
    const pathKey = Object.keys(envs[2] ?? {}).find((k) => k.toLowerCase() === 'path');
    expect(pathKey).toBeDefined();
    expect(envs.filter((e) => Object.keys(e).some((k) => k.toLowerCase() === 'path'))).toHaveLength(
      1,
    );
    expect(ran.at(-1)).toBe('pnpm compare');
  });

  it('takes --install in place of the automatic install, and none when it is empty', async () => {
    await runCompare(args('capture ok', ['--install', 'my install']), deps());
    expect(calls).toContain('my install @ clone');
    calls = [];
    await runCompare(args('capture ok', ['--install', '']), deps());
    expect(calls.filter((c) => c.includes('install'))).toEqual([]);
  });
});

describe('a run that names no spec file (SC-N42)', () => {
  it('is refused before anything is cloned, naming both ways out', async () => {
    const code = await runCompare(
      ['--game', 'cases', '--run', 'pnpm e2e --project=screens compare', '--repo', repo],
      deps(),
    );
    expect(code).toBe(1);
    expect(calls).toEqual([]);
    expect(said.join('\n')).toContain('name the capture spec file in --run');
    expect(said.join('\n')).toContain('pass --capture');
    expect(existsSync(places.root)).toBe(false);
  });
});

describe('the root and a game’s own files', () => {
  it('--root puts the comparison elsewhere, for the run and for --clean', async () => {
    const root = join(base, 'Pictures');
    expect(await runCompare(args('capture ok', ['--root', root]), deps())).toBe(0);
    expect(existsSync(join(root, 'cases', '0.51.0', 'index.md'))).toBe(true);
    expect(existsSync(places.root)).toBe(false);
    said = [];
    expect(await runCompare(['--clean', 'cases', '--root', root], deps())).toBe(0);
    expect(said[0]).toBe(`deleted ${join(root, 'cases')}`);
  });

  it('a failed run deletes what it made and keeps a file of the game’s own', async () => {
    mkdirSync(join(places.root, 'cases'), { recursive: true });
    writeFileSync(join(places.root, 'cases', 'owner.txt'), 'mine');
    expect(await runCompare(args('capture fails'), deps())).toBe(1);
    expect(existsSync(join(places.root, 'cases', '0.51.0'))).toBe(false);
    expect(readFileSync(join(places.root, 'cases', 'owner.txt'), 'utf8')).toBe('mine');
  });
});

describe('--clean', () => {
  it('deletes the folder and the temporary clone and says each', async () => {
    await runCompare(args('capture ok'), deps());
    mkdirSync(join(places.cloneRoot, 'cases'), { recursive: true });
    said = [];
    expect(await runCompare(['--clean', 'cases'], deps())).toBe(0);
    expect(said).toEqual([
      `deleted ${join(places.root, 'cases')}`,
      `deleted ${places.root}`,
      `deleted ${join(places.cloneRoot, 'cases')}`,
      `deleted ${places.cloneRoot}`,
    ]);
    expect([existsSync(places.root), existsSync(places.cloneRoot)]).toEqual([false, false]);
  });

  it('says there is nothing to delete, and names a leftover and ends non-zero', async () => {
    expect(await runCompare(['--clean', 'cases'], deps())).toBe(0);
    expect(said).toEqual(['nothing to delete']);
    mkdirSync(join(places.root, 'stuck', '0.51.0'), { recursive: true });
    said = [];
    expect(await runCompare(['--clean', 'stuck'], deps())).toBe(1);
    expect(said[0]).toContain(`NOT deleted ${join(places.root, 'stuck')}: EBUSY`);
  });
});

describe('arguments', () => {
  it('say the usage for --help, and a sentence and the usage for a mistake', async () => {
    expect(await runCompare(['--help'], deps())).toBe(0);
    expect(said).toEqual([compareUsage]);
    said = [];
    expect(await runCompare(['--game', 'cases'], deps())).toBe(1);
    expect(said[0]).toContain('--run is the game');
    expect(said[1]).toBe(compareUsage);
    said = [];
    expect(await runCompare(['--game', '../x', '--run', 'x'], deps())).toBe(1);
    expect(said[0]).toContain('letters, digits');
    expect(await runCompare(['--nonsense'], deps())).toBe(1);
  });

  it('read the kit version of the working tree, or say it is unknown', () => {
    expect(kitVersionOf(repo)).toBe('0.51.0');
    writeFileSync(join(repo, 'node_modules', '@seasonal', 'kit', 'package.json'), '{}');
    expect(kitVersionOf(repo)).toBe('unknown');
    expect(kitVersionOf(base)).toBe('unknown');
  });
});

describe('the real shell and git', () => {
  it('give the exit code of a command, the output of git, and an error for a git that fails', async () => {
    const real = realDeps(() => undefined);
    expect(await real.exec('node -e "process.exit(3)"', base, {})).toBe(3);
    expect(
      await real.exec('node -e "process.exit(Number(process.env.SK_TEST_CODE))"', base, {
        SK_TEST_CODE: '0',
      }),
    ).toBe(0);
    expect(real.git(['--version'], base)).toContain('git version');
    expect(() => real.git(['no-such-command'], base)).toThrow('git no-such-command failed');
  });

  // Starting and ending a real shell and node takes longer than 5 s on a loaded machine.
  it('stop only what it started', { timeout: 60_000 }, async () => {
    const real = realDeps(() => undefined);
    const waiting = real.exec('node -e "setTimeout(() => {}, 60000)"', base, {});
    // Give the process a moment to exist, then stop it: it ends, and nothing else does.
    await new Promise((done) => setTimeout(done, 300));
    stopStarted();
    expect(await waiting).not.toBe(0);
    stopStarted();
  });
});
