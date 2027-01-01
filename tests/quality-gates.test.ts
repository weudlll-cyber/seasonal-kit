/**
 * @file   tests/quality-gates.test.ts
 * @brief  The five code-quality gates are wired as K272 says: PR jobs on the base, a nightly stock, one config each.
 *
 * Responsibility: ci.yml has one `gate` job for each gate of tools/gate.mjs, in parallel (a matrix without
 *                 fail-fast), only on a pull request, each with the base branch checked out beside the change;
 *                 the nightly `quality-stock.yml` starts only by hand or by schedule, runs the stock and keeps its
 *                 report; the old nightly knip.yml is gone; every file the gates copy over the base exists; the
 *                 tools are devDependencies pinned exactly; the sonarjs rules are in the lint config only where
 *                 the gate asks (plain `pnpm lint` is unchanged); a change to a gate's config is not docs-only;
 *                 jscpd's ignores are each named, with their reason, in docs/tools/quality-gates.md.
 * Source:         new in the kit (K272).
 */
import { existsSync } from 'node:fs';

import { afterEach, describe, expect, it, vi } from 'vitest';

import { CONFIGS, GATES, main, runGate } from '../tools/gate.mjs';
import { readText as read, triggersOf } from './workflowText.js';

const ci = read('.github/workflows/ci.yml');
const gateJob = /\n {2}gate:\n([\s\S]*?)\n {2}showcase-shard:/.exec(ci)?.[1] ?? '';

describe('the pull request jobs', () => {
  it('are one job for each gate, side by side, and none cancels the others', () => {
    const matrix = /gate: \[([^\]]+)\]/
      .exec(gateJob)?.[1]
      ?.split(',')
      .map((g) => g.trim());
    expect(matrix).toEqual(Object.keys(GATES));
    expect(gateJob).toContain('fail-fast: false');
    expect(gateJob).toContain('name: gate ${{ matrix.gate }}');
  });

  it('run only on a pull request that changes more than docs, and are not required to merge', () => {
    expect(gateJob).toContain("github.event_name == 'pull_request'");
    expect(gateJob).toContain("needs.changes.outputs.docs_only != 'true'");
    expect(gateJob).toContain('needs: changes');
  });

  it('check out the base branch beside the change and give it to the tool', () => {
    expect(gateJob).toContain('ref: ${{ github.event.pull_request.base.sha }}');
    expect(gateJob).toContain('path: .base-checkout');
    expect(gateJob).toContain('GATE: ${{ matrix.gate }}');
    expect(gateJob).toContain('run: node tools/gate.mjs "$GATE" --base .base-checkout');
    // Neither checkout leaves the job token on the disk.
    expect(gateJob.match(/persist-credentials: false/g)).toHaveLength(2);
  });

  it('leave the folder of the base out of the other tools', () => {
    expect(read('eslint.config.js')).toContain("'.base-checkout/'");
    expect(read('.gitignore')).toContain('.base-checkout/');
  });
});

describe('the nightly stock', () => {
  const text = read('.github/workflows/quality-stock.yml');

  it('starts only by hand or by schedule, reads the repository only, and fails on no finding', () => {
    const triggers = triggersOf(text);
    expect([...triggers.matchAll(/^ {2}(\w+):/gm)].map((m) => m[1])).toEqual([
      'workflow_dispatch',
      'schedule',
    ]);
    expect(text).toContain('permissions:\n  contents: read\n');
    expect(text).toContain('run: node tools/gate.mjs stock --out gate-stock');
  });

  it('keeps the counts and the list, as the run summary and as an artifact', () => {
    expect(text).toContain('cat gate-stock/stock.md >> "$GITHUB_STEP_SUMMARY"');
    expect(text).toMatch(/upload-artifact@[0-9a-f]{40}/);
    expect(text).toContain('path: gate-stock');
  });

  it('replaces the nightly knip workflow of the kit: one place for each tool', () => {
    expect(existsSync(new URL('../.github/workflows/knip.yml', import.meta.url))).toBe(false);
    const commands = read('.github/workflows/static.yml').replace(/^[ \t]*#.*$/gm, '');
    expect(commands).not.toMatch(/jscpd|depcruise|dependency-cruiser/);
  });
});

describe('what the gates run', () => {
  it('copies only files that exist: the rules of the five tools', () => {
    expect(CONFIGS).toHaveLength(5);
    for (const file of CONFIGS) {
      expect(existsSync(new URL(`../${file}`, import.meta.url)), file).toBe(true);
    }
  });

  it('has the tools as devDependencies, pinned exactly', () => {
    const dev = (JSON.parse(read('package.json')) as { devDependencies: Record<string, string> })
      .devDependencies;
    for (const name of [
      'knip',
      'jscpd',
      'dependency-cruiser',
      'eslint-plugin-sonarjs',
      'stylelint',
      'stylelint-config-standard',
    ]) {
      expect(dev[name], name).toMatch(/^\d+\.\d+\.\d+$/);
    }
  });

  it('does not make a change to a gate’s config a docs-only change, so its jobs run', () => {
    const docs = /default: '(\^\(\[\^\/\]\+\\\.md\|[^']*)'/.exec(
      read('.github/workflows/changes.yml'),
    )?.[1];
    const pattern = new RegExp(docs ?? '$^');
    for (const file of [...CONFIGS, 'tools/gate.mjs', 'tools/gateKeys.mjs', 'sk-gate.json']) {
      expect(pattern.test(file), file).toBe(false);
    }
  });

  it('names each ignore of jscpd, with its reason, in the gates’ manual', () => {
    const config = JSON.parse(read('.jscpd.json')) as { ignore: string[]; path: string[] };
    const manual = read('docs/tools/quality-gates.md');
    for (const ignore of config.ignore) expect(manual, ignore).toContain(`\`${ignore}\``);
    for (const path of config.path)
      expect(existsSync(new URL(`../${path}`, import.meta.url)), path).toBe(true);
  });
});

describe('the sonarjs block of eslint.config.js', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  const pluginsOf = async (): Promise<string[]> => {
    vi.resetModules();
    const config = (await import('../eslint.config.js')) as {
      default: { plugins?: Record<string, unknown> }[];
    };
    return config.default.flatMap((block) => Object.keys(block.plugins ?? {}));
  };

  // Loading the config loads the whole typescript-eslint stack: slower than a unit test's default. 20 to 30 s alone, 70 s
  // on a loaded PC (it failed at 60 s twice), so 150 s, twice the loaded time (K345).
  const LOAD = 150_000;

  it(
    'is not there in a plain lint, so `pnpm lint --max-warnings 0` runs what it ran before',
    async () => {
      vi.stubEnv('SK_SONARJS', '');
      expect(await pluginsOf()).not.toContain('sonarjs');
    },
    LOAD,
  );

  it(
    'is added where the gate sets SK_SONARJS=1',
    async () => {
      vi.stubEnv('SK_SONARJS', '1');
      expect(await pluginsOf()).toContain('sonarjs');
    },
    LOAD,
  );
});

describe('tools/gate.mjs', () => {
  it('says how it is called, and fails with 2, when it gets nothing', async () => {
    const write = vi.spyOn(process.stderr, 'write').mockImplementation(() => true);
    expect(await main([])).toBe(2);
    expect(String(write.mock.calls[0]?.[0])).toContain('usage: sk-gate <');
    write.mockRestore();
  });

  it('refuses a gate it does not know', async () => {
    await expect(runGate('nope', '.')).rejects.toThrow(/No gate named "nope"/);
  });
});
