/**
 * @file   tests/gate-settings.test.ts
 * @brief  What a project changes in the five gates, and that the package ships the runner and the templates (K300).
 *
 * Responsibility: `readSettings` gives the defaults where a project has no `sk-gate.json`, takes what the file names,
 *                 and refuses a key or a value of the wrong shape with its name; `parseArgs` reads the command line
 *                 and refuses an option it does not know; `invocation` puts each setting into the one argument it
 *                 is for (the config files, the depcruise folders, the stylelint globs); the package has the `sk-gate`
 *                 command at `tools/gate.mjs` (a Node shebang), lists the runner's files and the six templates in
 *                 `files`, and every one of them exists; the kit's own `sk-gate.json` and the template's are valid
 *                 settings, and the template's config files are the ones the settings name.
 * Source:         new in the kit (K300).
 */
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

import { afterEach, describe, expect, it, vi } from 'vitest';

import { invocation, main } from '../tools/gate.mjs';
import { DEFAULT_CONFIGS, parseArgs, readSettings, SETTINGS_FILE } from '../tools/gateSettings.mjs';

const ROOT = resolve(import.meta.dirname, '..');
const read = (file: string): string => readFileSync(join(ROOT, file), 'utf8');

// A throw-away project folder with `sk-gate.json` holding `text`, or none.
function project(text?: string): string {
  const dir = mkdtempSync(join(tmpdir(), 'sk-gate-'));
  if (text !== undefined) writeFileSync(join(dir, SETTINGS_FILE), text);
  return dir;
}

describe('readSettings', () => {
  it('has the defaults where the project has no settings file', () => {
    const dir = project();
    expect(readSettings(dir)).toEqual({
      root: resolve(dir),
      configs: DEFAULT_CONFIGS,
      copy: ['eslint-sonarjs.config.js'],
      depcruise: ['src'],
      sonarjs: ['.'],
      stylelint: ['**/*.css'],
    });
  });

  it('takes what the file names and keeps the defaults for the rest', () => {
    const dir = project(
      JSON.stringify({
        configs: { knip: 'config/knip.json' },
        depcruise: ['apps/web/src', 'apps/server/src'],
      }),
    );
    const s = readSettings(dir);
    expect(s.configs).toEqual({ ...DEFAULT_CONFIGS, knip: 'config/knip.json' });
    expect(s.depcruise).toEqual(['apps/web/src', 'apps/server/src']);
    expect(s.stylelint).toEqual(['**/*.css']);
  });

  it('copies the template’s sonarjs block over the base unless the project names its own files', () => {
    expect(readSettings(project()).copy).toEqual(['eslint-sonarjs.config.js']);
    const own = readSettings(project(JSON.stringify({ copy: ['lint/rules.js', 'lint/more.js'] })));
    expect(own.copy).toEqual(['lint/rules.js', 'lint/more.js']);
  });

  it('reads the file `--config` names, which must be there', () => {
    const dir = project();
    const other = join(dir, 'gates.json');
    writeFileSync(other, JSON.stringify({ stylelint: ['web/**/*.css'] }));
    expect(readSettings(dir, other).stylelint).toEqual(['web/**/*.css']);
    expect(() => readSettings(dir, join(dir, 'missing.json'))).toThrow(/No settings file/);
  });
});

describe('readSettings: what it refuses', () => {
  it.each([[[]], [null], ['depcruise']])('refuses a file that is not an object: %j', (file) => {
    expect(() => readSettings(project(JSON.stringify(file)))).toThrow('sk-gate.json is an object');
  });

  it.each([
    [{ lint: [] }, '"lint" is not one of'],
    [{ depcruise: 'src' }, '"depcruise" is a list of strings'],
    [{ depcruise: [] }, '"depcruise" is a list of strings'],
    [{ sonarjs: 'src' }, '"sonarjs" is a list of strings'],
    [{ stylelint: ['a.css', 3] }, '"stylelint" is a list of strings'],
    [{ stylelint: [''] }, '"stylelint" is a list of strings'],
    [{ configs: [] }, '"configs" is an object'],
    [{ configs: null }, '"configs" is an object'],
    [{ configs: { eslint2: 'x.js' } }, '"configs.eslint2" is not one of'],
    [{ configs: { jscpd: 7 } }, '"configs.jscpd" is a file name'],
    [{ configs: { jscpd: '' } }, '"configs.jscpd" is a file name'],
    [{ copy: [] }, '"copy" is a list of strings'],
    [{ copy: 'a.js' }, '"copy" is a list of strings'],
  ])('refuses %j, naming the key', (file, message) => {
    expect(() => readSettings(project(JSON.stringify(file)))).toThrow(message);
  });
});

describe('parseArgs', () => {
  it('reads the gate and every option', () => {
    expect(
      parseArgs(['knip', '--base', 'b', '--out', 'o', '--root', 'r', '--config', 'c.json']),
    ).toEqual({ what: 'knip', base: 'b', out: 'o', root: 'r', config: 'c.json' });
  });

  it('leaves out an option that is not given, and takes the folder it is called from as the root', () => {
    const parsed = parseArgs(['stock']);
    expect(parsed).toEqual({ what: 'stock', root: process.cwd() });
    expect(parseArgs([]).what).toBeUndefined();
  });

  it.each([
    [['knip', '--verbose', 'x']],
    [['knip', '--base']],
    [['knip', '--base', '--out', 'o']],
    [['knip', 'base']],
  ])('refuses %j', (args) => {
    expect(() => parseArgs(args)).toThrow(/Unknown or incomplete option/);
  });
});

// K377: the type checker is loaded only for what the gate judges, so the folders it judges are the project's to name.
describe('the folders sonarjs lints', () => {
  const s = readSettings(project(), undefined);
  const custom = { ...s, sonarjs: ['a', 'b'] };
  const folders = (args: string[]): string[] => args.slice(2, -2);

  it('are the whole tree by default and what the file names otherwise', () => {
    expect(s.sonarjs).toEqual(['.']);
    const named = readSettings(project(JSON.stringify({ sonarjs: ['apps', 'scripts'] })));
    expect(named.sonarjs).toEqual(['apps', 'scripts']);
  });

  it('go to eslint as its files, the folders the tree has only', () => {
    expect(invocation('sonarjs', s).args).toEqual([
      '--config',
      'eslint.config.js',
      '.',
      '-f',
      'json',
    ]);
    expect(folders(invocation('sonarjs', custom).args)).toEqual(['a', 'b']);
    const tree = project();
    mkdirSync(join(tree, 'b'));
    expect(folders(invocation('sonarjs', custom, tree).args)).toEqual(['b']);
    expect(folders(invocation('sonarjs', custom, project()).args)).toEqual(['.']);
  });
});

describe('invocation: each setting goes to the one argument it is for', () => {
  const s = readSettings(project(), undefined);
  const custom = {
    ...s,
    configs: {
      knip: 'k.json',
      jscpd: 'j.json',
      depcruise: 'd.cjs',
      eslint: 'e.js',
      stylelint: 's.js',
    },
    depcruise: ['a/src', 'b/src'],
    stylelint: ['a/**/*.css'],
  };

  it('gives every tool its config file', () => {
    for (const [gate, file] of [
      ['knip', 'k.json'],
      ['jscpd', 'j.json'],
      ['depcruise', 'd.cjs'],
      ['sonarjs', 'e.js'],
      ['stylelint', 's.js'],
    ] as const) {
      const { args } = invocation(gate, custom);
      expect(args[args.indexOf('--config') + 1], gate).toBe(file);
    }
  });

  it('walks the folders depcruise is given and reads the globs stylelint is given', () => {
    expect(invocation('depcruise', custom).args.slice(-2)).toEqual(['a/src', 'b/src']);
    expect(invocation('depcruise', s).args.at(-1)).toBe('src');
    expect(invocation('stylelint', custom).args).toContain('a/**/*.css');
    expect(invocation('stylelint', s).args).toContain('**/*.css');
  });

  it('asks eslint for the sonarjs block, and nothing else asks for it', () => {
    expect(invocation('sonarjs', s).env).toEqual({ SK_SONARJS: '1' });
    for (const gate of ['knip', 'jscpd', 'depcruise', 'stylelint']) {
      expect(invocation(gate, s).env, gate).toBeUndefined();
    }
  });

  it('refuses a gate it does not know', () => {
    expect(() => invocation('nope', s)).toThrow(/No gate named "nope"/);
  });
});

describe('main', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('says how it is called, with the options, when it gets nothing', async () => {
    const write = vi.spyOn(process.stderr, 'write').mockImplementation(() => true);
    expect(await main([])).toBe(2);
    expect(String(write.mock.calls[0]?.[0])).toContain('[--root <dir>] [--config <file>]');
  });

  it('refuses the settings of a project that has a wrong one, before it runs a tool', async () => {
    const dir = project('{ "depcruise": "src" }');
    await expect(main(['knip', '--root', dir])).rejects.toThrow('"depcruise" is a list of strings');
  });
});

describe('the package ships the runner and the templates', () => {
  const pkg = JSON.parse(read('package.json')) as { bin: Record<string, string>; files: string[] };

  it('has the command sk-gate, at the file the kit’s own jobs run, started by Node', () => {
    expect(pkg.bin['sk-gate']).toBe('./tools/gate.mjs');
    expect(read('tools/gate.mjs').startsWith('#!/usr/bin/env node\n')).toBe(true);
    expect(read('.github/workflows/ci.yml')).toContain('node tools/gate.mjs "$GATE"');
  });

  it('lists the runner’s four files and the six templates, and each is there', () => {
    const wanted = [
      'tools/gate.mjs',
      'tools/gateKeys.mjs',
      'tools/gateSettings.mjs',
      'tools/newFindings.mjs',
      'docs/templates/knip.json',
      'docs/templates/jscpd.json',
      'docs/templates/dependency-cruiser.cjs',
      'docs/templates/eslint-sonarjs.config.js',
      'docs/templates/stylelint.config.js',
      'docs/templates/sk-gate.json',
    ];
    for (const file of wanted) {
      expect(pkg.files, file).toContain(file);
      expect(existsSync(join(ROOT, file)), file).toBe(true);
    }
  });

  it('imports nothing of the runner from outside what it ships', () => {
    const shipped = pkg.files.filter((f) => f.startsWith('tools/')).map((f) => f.slice(6));
    for (const file of shipped) {
      for (const [, target] of read(`tools/${file}`).matchAll(/from '\.\/([\w.]+)'/g)) {
        expect(shipped, `${file} imports ${String(target)}`).toContain(target);
      }
    }
  });

  it('has settings of its own for the kit, and a template for a game, both valid', () => {
    const kit = readSettings(ROOT);
    expect(kit.stylelint).toEqual(['css/**/*.css', 'showcase/**/*.css']);
    expect(Object.values(kit.configs).every((f) => existsSync(join(ROOT, f)))).toBe(true);
    const template = readSettings(ROOT, join(ROOT, 'docs/templates/sk-gate.json'));
    expect(template.configs).toEqual(DEFAULT_CONFIGS);
  });
});
