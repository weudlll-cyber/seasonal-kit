/**
 * @file   src/testing/playPage.ts
 * @brief  The report of a played match (K172): one self-contained picture page and a short summary.
 *
 * Responsibility: `playPage(game, record)` is one HTML document with every picture inside it: the
 *                 findings first (time, role, window, what, picture): those seen at rest and, in a
 *                 list of their own, those seen only while something moved; then the phase pictures grouped by phase, role
 *                 and window with their frame sequences, all at full size. `playSummary(game,
 *                 record)` is the Markdown of the findings per window and the probe's cost, for a
 *                 run page. Every text from the game is escaped.
 * Depends on:     ./playLoop
 * Source:         new in the kit (owner decision of 2026-12-12).
 */
import { SLICE_BUDGET_MS, type Cost, type Finding, type PlayRecord } from './playLoop.js';
import { MATCH } from './playPlace.js';

const escape = (text: string): string =>
  text.replace(/[&<>"]/g, (c) => `&#${String(c.charCodeAt(0))};`);

const image = (picture: Buffer, alt: string): string =>
  `<img loading="lazy" alt="${escape(alt)}" src="data:image/jpeg;base64,${picture.toString('base64')}">`;

export const matchTime = (ms: number): string => {
  const s = Math.round(ms / 1000);
  return `${String(Math.floor(s / 60))}:${String(s % 60).padStart(2, '0')}`;
};

// The probe's cost over the run: passes, what a pass held the page for at once (its longest slice:
// median and worst), where the slowest ones spent it, and what a whole pass took.
export function costLine(costs: readonly Cost[]): string {
  const sorted = [...costs].sort((a, b) => a.ms - b.ms);
  const worst = sorted.at(-1);
  if (worst === undefined) return 'The probe made no pass.';
  const median = (list: readonly number[]): string =>
    (list[Math.floor(list.length / 2)] ?? 0).toFixed(0);
  const whole = costs.map((c) => c.total).sort((a, b) => a - b);
  const slow = sorted.filter((c) => c.ms > SLICE_BUDGET_MS).reverse();
  const where = [...new Set(slow.map((c) => `${c.window}: ${c.slowest}`))].slice(0, 5);
  return (
    `The probe: ${String(sorted.length)} passes. Longest unbroken slice of a pass: median ` +
    `${median(sorted.map((c) => c.ms))} ms, worst ${worst.ms.toFixed(0)} ms, ` +
    `${String(slow.length)} over ${String(SLICE_BUDGET_MS)} ms` +
    (slow.length === 0 ? '' : ` (slowest part: ${where.join('; ')})`) +
    `. A whole pass: median ${median(whole)} ms, worst ${(whole.at(-1) ?? 0).toFixed(0)} ms.`
  );
}

// Who saw it: the match itself, or a role in a window in a phase.
const whose = (f: Finding): string =>
  f.role === MATCH ? MATCH : [f.role, f.window, f.phase].map(escape).join(' · ');

const row = (f: Finding): string =>
  `<article><h3>${matchTime(f.at)} · ${whose(f)}</h3>` +
  `<p><b>${escape(f.kind)}</b> ${escape(f.what)}</p>` +
  `${image(f.picture, f.what)}</article>`;

const list = (title: string, found: readonly Finding[]): string =>
  `<section><h2>${title} (${String(found.length)})</h2>${found.map(row).join('') || '<p>None.</p>'}</section>`;

const unique = (names: readonly string[]): string[] => [...new Set(names)];

function phaseBlock(record: PlayRecord, phase: string): string {
  const pictures = record.pictures.filter((p) => p.phase === phase);
  const roles = unique(pictures.map((p) => p.role)).map((role) => {
    const windows = unique(pictures.filter((p) => p.role === role).map((p) => p.window)).map(
      (window) => {
        const same = (p: { role: string; window: string; phase: string }): boolean =>
          p.role === role && p.window === window && p.phase === phase;
        const stills = pictures
          .filter(same)
          .map(
            (p) =>
              `<figure><figcaption>${escape(window)} · ${p.when} · ${matchTime(p.at)}</figcaption>` +
              `${image(p.picture, `${phase} ${role} ${window} ${p.when}`)}</figure>`,
          );
        const moving = record.frames
          .filter(same)
          .map(
            (f) =>
              `<figure><figcaption>${escape(window)} · motion · ${matchTime(f.at)}</figcaption>` +
              `<div class="frames">${f.pictures.map((p) => image(p, 'frame')).join('')}</div></figure>`,
          );
        return `<div class="row">${stills.join('')}</div>${moving.join('')}`;
      },
    );
    return `<h3>${escape(role)}</h3>${windows.join('')}`;
  });
  return `<section><h2>${escape(phase)}</h2>${roles.join('')}</section>`;
}

// The page's rules, a file beside it (./play writes it): the page has no script and no style of
// its own, which a `style-src 'self'` policy refuses (v0.64.6).
export const REPORT_SHEET = 'report.css';
export const REPORT_CSS = [
  'body{font:14px system-ui;margin:16px;background:#fff;color:#111}',
  'img{border:1px solid #888;max-width:none;display:block}',
  '.row,.frames{display:flex;gap:12px;align-items:flex-start;overflow-x:auto}figure{margin:0 0 12px}',
].join('');

export function playPage(game: string, record: PlayRecord): string {
  const rest = record.findings.filter((f) => !f.moving);
  const moving = record.findings.filter((f) => f.moving);
  return [
    '<!doctype html><html lang="en"><meta charset="utf-8">',
    `<title>Played match: ${escape(game)}</title>`,
    `<link rel="stylesheet" href="${REPORT_SHEET}">`,
    `<h1>Played match: ${escape(game)}</h1><p>${escape(costLine(record.costs))}</p>`,
    list('Findings at rest', rest),
    list('While something moved, for the owner’s decision', moving),
    unique(record.phases)
      .map((phase) => phaseBlock(record, phase))
      .join(''),
    '</html>',
  ].join('\n');
}

export function playSummary(game: string, record: PlayRecord): string {
  // The match's own findings have a row of their own.
  const windows = unique([
    ...record.pictures.map((p) => p.window),
    ...record.findings.filter((f) => f.window === MATCH).map((f) => f.window),
  ]);
  const rows = windows.map((window) => {
    const mine = record.findings.filter((f) => f.window === window);
    const still = mine.filter((f) => !f.moving).length;
    return `| ${window} | ${String(still)} | ${String(mine.length - still)} |`;
  });
  return [
    `## Played match: ${game}`,
    '',
    '| Window | Findings | Only while moving |',
    '| --- | --- | --- |',
    ...rows,
    '',
    costLine(record.costs),
    '',
  ].join('\n');
}
