/**
 * @file   tests/static-nightly.test.ts
 * @brief  The static-analysis workflow stays a nightly report (K165, v0.58.0): never a check of a
 *         change, every tool pinned, and the kit's dependency rules mean what they say.
 *
 * Responsibility: the template workflow and the kit's copy start only by hand or on a schedule,
 *                 read the repository only, run each of the six tools pinned to an exact version
 *                 (Trivy fs by digest too, v0.67.2, K229),
 *                 and run in bash with pipefail (a tool that cannot run is not hidden by `tee`);
 *                 the kit's .dependency-cruiser.cjs and the games' template name their rules, all
 *                 `warn`, and the kit's patterns forbid exactly the imports they name. The manual
 *                 mutation workflow (v0.67.3, K237) is held here too: by hand only, both Stryker
 *                 packages pinned.
 * Source:         new in the kit.
 */
import { createRequire } from 'node:module';

import { describe, expect, it } from 'vitest';

import { readText as read, triggersOf } from './workflowText.js';

const load = createRequire(import.meta.url);

interface Rule {
  name: string;
  severity: string;
  from: { path?: string; pathNot?: string };
  to: { path?: string; circular?: boolean };
}
const rulesOf = (file: string): Rule[] => (load(file) as { forbidden: Rule[] }).forbidden;

describe.each(['docs/templates/static.yml', '.github/workflows/static.yml'])(
  'the workflow %s',
  (file) => {
    const text = read(file);

    it('starts only by hand or nightly and reads the repository only', () => {
      const triggers = triggersOf(text);
      expect([...triggers.matchAll(/^ {2}(\w+):/gm)].map((m) => m[1])).toEqual([
        'workflow_dispatch',
        'schedule',
      ]);
      expect(text).toContain('permissions:\n  contents: read\n');
      expect(text).toContain('defaults:\n  run:\n    shell: bash\n');
    });

    it('runs its tools, each pinned to an exact version', () => {
      for (const pinned of [
        // The image is the job's `env`, in the form Renovate reads, and the command uses it.
        /TRIVY_IMAGE: ghcr\.io\/aquasecurity\/trivy:\d+\.\d+\.\d+@sha256:[0-9a-f]{64}\n/,
        /"\$TRIVY_IMAGE" fs /,
        /zizmor==\d+\.\d+\.\d+ zizmor/,
        /actionlint@v\d+\.\d+\.\d+/,
        /semgrep==\d+\.\d+\.\d+ semgrep scan --config p\/default/,
      ]) {
        expect(text).toMatch(pinned);
      }
    });

    // jscpd and dependency-cruiser are two of the kit's gates since K272 (a devDependency, ci.yml job `gate`):
    // the kit's copy does not run them a second time, the games' template still does.
    it.each([
      [/jscpd@\d+\.\d+\.\d+/, 'jscpd'],
      [
        /--package=dependency-cruiser@\d+\.\d+\.\d+ --package=typescript@\d+\.\d+\.\d+ depcruise/,
        'dependency-cruiser',
      ],
    ])('%s: %s runs here only in the template', (pattern) => {
      expect(pattern.test(text)).toBe(file.startsWith('docs/templates/'));
    });

    it('scans with the Trivy image of the scan workflow, by the same digest (03-15)', () => {
      const image = /TRIVY_IMAGE: (ghcr\.io\/aquasecurity\/trivy:[\w.]+@sha256:[0-9a-f]{64})/.exec(
        read('.github/workflows/scan.yml'),
      )?.[1];
      expect(image).toBeDefined();
      expect(text).toContain(`TRIVY_IMAGE: ${image ?? ''}\n`);
    });

    it('turns the exit code for findings off in each tool that has one', () => {
      expect(text).toContain('--no-exit-codes');
      expect(text).toContain('[ "$status" -le 1 ]');
      const commands = text.replace(/^[ \t]*#.*$/gm, '');
      expect(commands).not.toMatch(/--error|--threshold/);
    });
  },
);

describe.each(['.dependency-cruiser.cjs', 'docs/templates/dependency-cruiser.cjs'])(
  'the rules %s',
  (file) => {
    const rules = rulesOf(`../${file}`);

    it('are all warnings, so the nightly run stays green', () => {
      expect(rules.length).toBeGreaterThan(2);
      for (const rule of rules) expect(rule.severity, rule.name).toBe('warn');
      expect(rules.find((r) => r.name === 'no-circular')?.to.circular).toBe(true);
    });
  },
);

describe('the kit’s own folder rules', () => {
  const rules = rulesOf('../.dependency-cruiser.cjs');
  const rule = (name: string): Rule => rules.find((r) => r.name === name) as Rule;
  // Whether a rule forbids `from` importing `to`, as dependency-cruiser reads the patterns.
  const forbids = (name: string, from: string, to: string): boolean => {
    const r = rule(name);
    const in_ = (pattern: string | undefined, path: string): boolean =>
      pattern !== undefined && new RegExp(pattern).test(path);
    const fromOk =
      (r.from.path === undefined || in_(r.from.path, from)) && !in_(r.from.pathNot, from);
    return fromOk && in_(r.to.path, to);
  };

  it('keep Node-only code out of the page, and the page out of the server', () => {
    expect(forbids('page-not-server', 'src/fit.ts', 'src/server/steps.ts')).toBe(true);
    expect(forbids('page-not-server', 'src/react/Figure.tsx', 'src/server/steps.ts')).toBe(true);
    expect(forbids('page-not-server', 'src/testing/sweep.ts', 'src/server/steps.ts')).toBe(false);
    expect(forbids('page-not-server', 'src/server/steps.ts', 'src/server/identity.ts')).toBe(false);
    expect(forbids('server-not-page', 'src/server/steps.ts', 'src/react/Figure.tsx')).toBe(true);
    expect(forbids('server-not-page', 'src/server/steps.ts', 'src/stepShape.ts')).toBe(false);
  });

  it('keep the test tools out of the product, and test files out of imports', () => {
    expect(forbids('product-not-testing', 'src/fit.ts', 'src/testing/probe.ts')).toBe(true);
    expect(forbids('product-not-testing', 'src/testing/sweep.ts', 'src/testing/probe.ts')).toBe(
      false,
    );
    expect(forbids('product-not-testing', 'src/fit.test.ts', 'src/testing/probe.ts')).toBe(false);
    expect(forbids('no-test-import', 'src/fit.ts', 'src/fit.test.ts')).toBe(true);
    expect(forbids('no-test-import', 'tests/x.test.ts', 'src/fit.test.ts')).toBe(false);
  });
});

// Mutation testing (v0.67.3, K236): by hand only, report only, Stryker pinned and added for the run.
describe('the mutation workflow', () => {
  const text = read('.github/workflows/mutation.yml');

  it('starts only by hand and reads the repository only', () => {
    const triggers = triggersOf(text);
    expect([...triggers.matchAll(/^ {2}(\w+):/gm)].map((m) => m[1])).toEqual(['workflow_dispatch']);
    expect(text).toContain('permissions:\n  contents: read\n');
    expect(text).toContain('defaults:\n  run:\n    shell: bash\n');
  });

  it('pins both Stryker packages to the same exact version, runs no install script, sets no threshold', () => {
    const core = /@stryker-mutator\/core@(\d+\.\d+\.\d+)/.exec(text)?.[1];
    expect(core).toBeDefined();
    expect(text).toContain(`@stryker-mutator/vitest-runner@${core ?? ''}`);
    // The frozen install is the shared setup action's (no cache here: `cache: 'false'`), and it
    // refuses install scripts; the Stryker packages added after it do too.
    expect(text).toMatch(/uses: \.\/\.github\/actions\/setup\n\s+with:\n\s+cache: 'false'\n/);
    expect(read('.github/actions/setup/action.yml')).toMatch(
      /run: pnpm install --frozen-lockfile --ignore-scripts/,
    );
    expect(text.match(/run: pnpm (?:install|add) .*--ignore-scripts/g)?.length).toBe(1);
    expect(text).not.toMatch(/--thresholds|"break"/);
  });
});
