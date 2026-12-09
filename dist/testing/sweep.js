import { probe } from './probe.js';
import { notVisible } from './probeBase.js';
import { applyTheme, SWEEP_SIZES } from './screens.js';
import { checksOf } from './sweepChecks.js';
import { floorLines, leftOut, uncheckedFloors } from './sweepFloors.js';
import { motionEnded, stillMoving } from './sweepMotion.js';
import { shardUnits } from './sweepShard.js';
import { setupGroups, unitsOf } from './sweepShare.js';
// The probe's answer as report lines.
function linesOf(seen) {
    const named = (l, list) => list.map((i) => `${l}: ${i}`);
    return [
        ...(seen.hScroll ? ['the page scrolls sideways'] : []),
        ...named('outside the window', seen.outside),
        ...named('cut text', seen.cut),
        ...named('small control', seen.smallTargets),
        ...named('overlapping control', seen.overlaps),
        ...named('clipped fitted root', seen.clippedFits),
        ...named('fitted screen scrolls in a window it should fit', seen.fitScrolls),
        ...named('text size outside the tokens', seen.textSizes),
    ];
}
const sizeName = (size) => `${String(size.width)}x${String(size.height)}`;
// An error's first line: the rest is a call log or a stack.
const firstLine = (error) => (error instanceof Error ? error.message : String(error)).split('\n')[0] ?? '';
function allows(known, line) {
    if (typeof known === 'string')
        return line.includes(known);
    return line.includes(known.finding) && line.endsWith(notVisible());
}
// What still moves when the wait gives up, as a finding; nothing on a still screen.
async function motionLines(page, meant = []) {
    const moving = await motionEnded(page, meant);
    return typeof moving === 'string' ? [stillMoving(moving)] : [];
}
// axe's findings, on a screen that came to rest again: the probe takes its time, and a fade a
// game's timer starts meanwhile would be judged as poor contrast. `contrast` asks for that rule
// alone (the kit's finder runs only it; a finder of the game's own is filtered to it).
async function axeLines(page, axe, mode, meant = []) {
    if (axe === false || mode === false)
        return [];
    const moving = await motionLines(page, meant);
    if (mode === 'full')
        return [...moving, ...(await axe(page)).map((v) => `axe: ${v}`)];
    const seen = await axe(page, { contrastOnly: true });
    return [
        ...moving,
        ...seen.filter((v) => v.startsWith('color-contrast:')).map((v) => `axe: ${v}`),
    ];
}
// One screen in one look: opened afresh, so a layout that measures on load sees the real size.
async function findingsOf(page, screen, look, run) {
    const { options, checks } = run;
    await page.setViewportSize(look.size);
    const where = `${screen.name} ${sizeName(look.size)} ${String(look.font)}px ${look.theme}`;
    // A screen that does not open is a finding of its own; the others are still seen.
    try {
        await screen.open(page);
    }
    catch (error) {
        return [`${where}: did not open: ${firstLine(error)}`];
    }
    // A page's own size logic hears that the root font changed: nothing else tells it so.
    await page.evaluate((px) => {
        document.documentElement.style.fontSize = `${String(px)}px`;
        document.dispatchEvent(new CustomEvent('sk-root-font', { detail: { fontSize: px } }));
    }, look.font);
    await applyTheme(page, look.theme);
    // A pixel off the height and back: parts that measure on a resize (the fitted screens) measure
    // again with the new font.
    await page.setViewportSize({ ...look.size, height: look.size.height - 1 });
    await page.setViewportSize(look.size);
    // The wait's quiet moment gives resize observers their frames to run and paint, too.
    const found = [
        ...(await motionLines(page, screen.intendedMotion)),
        ...(checks.probe
            ? linesOf(await probe(page, options.targetPx, screen.intendedOverlaps, options))
            : []),
        ...(checks.floors ? await floorLines(page, screen.floors ?? [], look) : []),
        ...(await axeLines(page, options.axe, checks.axe, screen.intendedMotion)),
    ];
    // The same part may still move at both waits: said once.
    return [...new Set(found)]
        .filter((line) => !(screen.allow ?? []).some((known) => allows(known, line)))
        .map((line) => `${where}: ${line}`);
}
// The default walk's looks in dark, for contrast: layout is the same in both themes (K128).
const DARK_LOOKS = [
    { width: 1280, height: 720 },
    { width: 390, height: 844 },
].map((size) => ({ size, font: 16, theme: 'dark' }));
function looksOf(options) {
    // A game that names its sizes or themes gets every combination, as before K128.
    const own = options.sizes !== undefined || options.themes !== undefined;
    const themes = options.themes ?? (own ? ['light', 'dark'] : ['light']);
    const sizes = [...(options.sizes ?? SWEEP_SIZES), ...(options.edges ?? [])];
    const fonts = options.fonts ?? [16, 32];
    const walked = sizes.flatMap((size) => fonts.flatMap((font) => themes.map((theme) => ({ size, font, theme }))));
    return own ? walked : [...walked, ...DARK_LOOKS.filter((dark) => fonts.includes(dark.font))];
}
// The setup of a unit of screens: a shared one, or the one screen's own.
function setupOf(unit) {
    const first = unit[0];
    if (first?.shared !== undefined) {
        return { ...first.shared, what: unit.map((s) => s.name).join(', ') };
    }
    return { run: first?.setup, perSize: first?.setupPerSize === true, what: first?.name ?? '' };
}
// Every look of the screens of one unit (one screen, or those of one shared setup), each group of
// looks after one run of the setup.
async function unitFindings(page, unit, looks, run) {
    const findings = [];
    const setup = setupOf(unit);
    const kind = unit[0]?.shared === undefined ? 'its setup' : 'its shared setup';
    for (const group of setupGroups(setup.perSize, looks)) {
        try {
            await setup.run?.(page);
        }
        catch (error) {
            const at = setup.perSize ? ` ${group.map((l) => sizeName(l.size))[0] ?? ''}` : '';
            findings.push(`${setup.what}${at}: ${kind} failed: ${firstLine(error)}`);
            continue;
        }
        for (const screen of unit) {
            for (const look of group)
                findings.push(...(await findingsOf(page, screen, look, run)));
        }
    }
    return findings;
}
// A floor that no look checks would pass for ever, like a sweep with nothing to see. A walk with
// sizes of its own is narrowed on purpose: there a floor of other sizes is left out, and said.
function refuseUnchecked(screens, looks, options) {
    const note = options.note ?? ((line) => void process.stderr.write(`${line}\n`));
    for (const screen of screens) {
        for (const floor of uncheckedFloors(screen.floors ?? [], looks)) {
            const what = `${screen.name}’s floor "${floor.selector}" (${floor.decision})`;
            if (options.sizes === undefined || !leftOut(floor, looks)) {
                throw new Error(`${what} is checked at no look`);
            }
            note(`sweep: ${what} is left out: none of its sizes is in this walk`);
        }
    }
}
export async function sweep(page, screens, options) {
    const looks = looksOf(options);
    // Nothing to look at would pass every time.
    if (screens.length === 0 || looks.length === 0)
        throw new Error('the sweep has nothing to see');
    const checks = checksOf(options.checks, options.axe !== false);
    // One part (`shard`, or SK_SWEEP_SHARD), counted over the process's calls; none may fall here.
    const units = shardUnits(unitsOf(screens), options.shard ?? process.env['SK_SWEEP_SHARD']);
    const walked = units.flat();
    // A floor no look checks would pass for ever; a run that leaves the floors out checks none.
    if (checks.floors)
        refuseUnchecked(walked, looks, options);
    const findings = [];
    for (const unit of units) {
        findings.push(...(await unitFindings(page, unit, looks, { options, checks })));
    }
    if (findings.length > 0) {
        throw new Error(`the sweep found ${String(findings.length)}:\n${findings.join('\n')}`);
    }
    return walked.length * looks.length;
}
