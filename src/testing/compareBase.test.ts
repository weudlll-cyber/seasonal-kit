/**
 * @file   src/testing/compareBase.test.ts
 * @brief  What `sk-compare` puts into the base clone for a first adoption (v0.52.1, K140).
 *
 * Responsibility: `captureFiles` takes `--capture`, else the spec file the run command names, else
 *                 nothing; `copyCapture` copies files and folders from the working tree into the
 *                 clone at the same place and refuses a path outside the repository or one that is
 *                 not there; `overlayTesting` makes the clone's `@seasonal/kit/testing` the working
 *                 tree's kit: the new `dist` beside the old as `dist-compare`, the old entry a
 *                 one-line re-export, the old file replaced and never written into (a hard link
 *                 to it keeps its content), the old pages and CSS untouched; a missing kit on
 *                 either side, and a kit that lies outside the clone, are refused and change
 *                 nothing. All on temporary folders of this test's own.
 * Depends on:     vitest, node:fs, node:os, node:path
 * Source:         new in the kit.
 */
import {
  existsSync,
  linkSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { captureFiles, copyCapture, overlayTesting, requireCapture } from './compareBase.js';

let base = '';
let repo = '';
let clone = '';

const put = (file: string, text: string): void => {
  mkdirSync(join(file, '..'), { recursive: true });
  writeFileSync(file, text);
};
const KIT = join('node_modules', '@seasonal', 'kit');

beforeEach(() => {
  base = mkdtempSync(join(tmpdir(), 'sk-compare-base-'));
  repo = join(base, 'game');
  clone = join(base, 'clone');
  mkdirSync(repo);
  mkdirSync(clone);
});

afterEach(() => {
  rmSync(base, { recursive: true, force: true });
});

describe('captureFiles', () => {
  it('takes --capture, else the spec file the run command names, else nothing', () => {
    expect(captureFiles('x', 'e2e/a.spec.ts, playwright.config.ts', repo)).toEqual([
      'e2e/a.spec.ts',
      'playwright.config.ts',
    ]);
    const run = 'pnpm exec playwright test e2e/compare.spec.ts --project=c';
    expect(captureFiles(run, undefined, repo)).toEqual(['e2e/compare.spec.ts']);
    expect(captureFiles('node capture.mjs', undefined, repo)).toEqual([]);
    expect(captureFiles('x', ' , ', repo)).toEqual([]);
  });

  it('carries the config the run uses: --config, else the nearest one up from the spec', () => {
    const run = 'playwright test e2e/compare.spec.ts';
    put(join(repo, 'playwright.config.ts'), 'root');
    expect(captureFiles(run, undefined, repo)).toEqual([
      'e2e/compare.spec.ts',
      'playwright.config.ts',
    ]);
    // The nearest one wins over the one above it.
    put(join(repo, 'e2e', 'playwright.config.mjs'), 'near');
    expect(captureFiles(run, undefined, repo)).toEqual([
      'e2e/compare.spec.ts',
      join('e2e', 'playwright.config.mjs'),
    ]);
    // --config (or -c) names it, and a file that is not there is no config.
    put(join(repo, 'e2e', 'other.config.ts'), 'named');
    expect(captureFiles(`${run} --config e2e/other.config.ts`, undefined, repo)).toEqual([
      'e2e/compare.spec.ts',
      'e2e/other.config.ts',
    ]);
    expect(captureFiles(`${run} -c none.ts`, undefined, repo)).toEqual(['e2e/compare.spec.ts']);
    // A spec at the root, with no config anywhere.
    expect(captureFiles('playwright test x.spec.ts', undefined, join(base, 'empty'))).toEqual([
      'x.spec.ts',
    ]);
  });
});

describe('requireCapture', () => {
  it('refuses a run that names no spec file without --capture, and names both ways out', () => {
    // A filter by name copies nothing into the base (Seasonal Cases SC-N42).
    expect(() => {
      requireCapture('pnpm e2e --project=screens compare', undefined, repo);
    }).toThrow(/name the capture spec file in --run.*or pass --capture/s);
    expect(() => {
      requireCapture('pnpm e2e', ' , ', repo);
    }).toThrow('names no spec file');
  });

  it('passes a run that names a spec file, a --capture, or a script whose body names one', () => {
    expect(() => {
      requireCapture('pnpm exec playwright test e2e/a.spec.ts', undefined, repo);
    }).not.toThrow();
    expect(() => {
      requireCapture('pnpm e2e compare', 'e2e/a.spec.ts', repo);
    }).not.toThrow();
    put(
      join(repo, 'package.json'),
      JSON.stringify({ scripts: { compare: 'playwright test e2e/c.spec.ts' } }),
    );
    expect(() => {
      requireCapture('pnpm compare', undefined, repo);
    }).not.toThrow();
    // A script whose body names none is refused as well.
    put(join(repo, 'package.json'), JSON.stringify({ scripts: { compare: 'node capture.mjs' } }));
    expect(() => {
      requireCapture('pnpm compare', undefined, repo);
    }).toThrow('names no spec file');
  });
});

describe('copyCapture', () => {
  it('copies a file and a folder to the same place in the clone, and says what', () => {
    put(join(repo, 'e2e', 'capture.spec.ts'), 'the test');
    put(join(repo, 'e2e', 'fixtures', 'a.json'), '{}');
    expect(copyCapture(repo, clone, ['e2e/capture.spec.ts', 'e2e/fixtures'])).toEqual([
      join('e2e', 'capture.spec.ts'),
      join('e2e', 'fixtures'),
    ]);
    expect(readFileSync(join(clone, 'e2e', 'capture.spec.ts'), 'utf8')).toBe('the test');
    expect(existsSync(join(clone, 'e2e', 'fixtures', 'a.json'))).toBe(true);
  });

  it('refuses a path outside the repository and one that is not there, copying nothing', () => {
    put(join(base, 'outside.spec.ts'), 'x');
    expect(() => copyCapture(repo, clone, ['../outside.spec.ts'])).toThrow('inside the repository');
    expect(() => copyCapture(repo, clone, [join(base, 'outside.spec.ts')])).toThrow(
      'inside the repository',
    );
    expect(() => copyCapture(repo, clone, ['.'])).toThrow('inside the repository');
    expect(() => copyCapture(repo, clone, ['e2e/none.spec.ts'])).toThrow('not in the working tree');
    expect(existsSync(join(clone, 'outside.spec.ts'))).toBe(false);
  });
});

// A kit with a testing entry, and a page and a stylesheet that must stay as they are.
const installKit = (root: string, marker: string): void => {
  put(join(root, KIT, 'dist', 'testing', 'index.js'), `export const kit = '${marker}';\n`);
  put(join(root, KIT, 'dist', 'react', 'index.js'), `// ${marker} react\n`);
  put(join(root, KIT, 'css', 'frames.css'), `/* ${marker} */\n`);
};

describe('overlayTesting', () => {
  it('makes the clone’s testing entry the working tree’s kit and leaves its pages and CSS alone', () => {
    installKit(repo, 'new');
    installKit(clone, 'old');
    overlayTesting(clone, repo);
    const old = join(clone, KIT);
    expect(readFileSync(join(old, 'dist', 'testing', 'index.js'), 'utf8')).toBe(
      "export * from '../../dist-compare/testing/index.js';\n",
    );
    expect(readFileSync(join(old, 'dist-compare', 'testing', 'index.js'), 'utf8')).toContain('new');
    expect(readFileSync(join(old, 'dist', 'react', 'index.js'), 'utf8')).toContain('old react');
    expect(readFileSync(join(old, 'css', 'frames.css'), 'utf8')).toContain('old');
    // A second run starts again from the new kit, and the working tree's kit is not touched.
    overlayTesting(clone, repo);
    expect(readFileSync(join(repo, KIT, 'dist', 'testing', 'index.js'), 'utf8')).toContain('new');
  });

  it('replaces the old entry and never writes into it: a hard link to it keeps its content', () => {
    installKit(repo, 'new');
    installKit(clone, 'old');
    const entry = join(clone, KIT, 'dist', 'testing', 'index.js');
    const store = join(base, 'store-copy.js');
    linkSync(entry, store);
    overlayTesting(clone, repo);
    expect(readFileSync(store, 'utf8')).toBe("export const kit = 'old';\n");
  });

  it('refuses a missing kit on either side, and one that lies outside the clone', () => {
    installKit(clone, 'old');
    expect(() => {
      overlayTesting(clone, repo);
    }).toThrow('adoption tree has no installed kit');
    installKit(repo, 'new');
    rmSync(join(clone, 'node_modules'), { recursive: true });
    expect(() => {
      overlayTesting(clone, repo);
    }).toThrow('base has no installed kit');
    // The base's kit is a link to a folder elsewhere, as a store shared between projects.
    const shared = join(base, 'shared-store');
    installKit(shared, 'shared');
    mkdirSync(join(clone, 'node_modules', '@seasonal'), { recursive: true });
    symlinkSync(join(shared, KIT), join(clone, KIT), 'junction');
    expect(() => {
      overlayTesting(clone, repo);
    }).toThrow('lies outside the clone');
    expect(existsSync(join(shared, KIT, 'dist-compare'))).toBe(false);
    expect(readFileSync(join(shared, KIT, 'dist', 'testing', 'index.js'), 'utf8')).toContain(
      'shared',
    );
  });
});
