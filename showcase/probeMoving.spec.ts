/**
 * @file   showcase/probeMoving.spec.ts
 * @brief  The probe does not judge a part that is in motion, however the motion is driven (K287, KF-8 completed).
 *
 * Responsibility: a solid part lies over a line of text. Driven by a script frame by frame (no animation or
 *                 transition for `stillRunning` to list, as Seasonal Cases' owner badge slid), it is in motion once the
 *                 probe's boxes are noted a moment before the judging (`noteBoxes`, as a played match does before a
 *                 pass): the cover is not a finding. The same part standing still over the text is judged as before.
 *                 It fails on the old `shown`, which saw only animations and transitions.
 * Depends on: @playwright/test, ../src/testing/probe
 * Source:     new in the kit (v0.68.0, kit fault KF-12).
 */
import { inPage, probe } from '../src/testing/probe.js';

import { expect, test } from './csp.js';

const PAGE =
  '<p id="t" style="margin:40px;font-size:20px;width:300px">A line of text that something lies over</p>' +
  '<div id="c" style="position:absolute;left:30px;top:30px;width:700px;height:70px;background:#c00"></div>';

// The part's own script, one step each frame: 2 px a frame, so no two frames stand alike.
const DRIVE =
  'let n = 0; const c = document.getElementById("c"); ' +
  'const step = () => { n += 1; c.style.left = (30 + n * 2) + "px"; if (n < 120) requestAnimationFrame(step); }; ' +
  'requestAnimationFrame(step);';

async function covered(page: import('@playwright/test').Page, drive: boolean): Promise<string[]> {
  await page.setViewportSize({ width: 1280, height: 630 });
  await page.setContent(PAGE);
  if (drive) await page.evaluate(DRIVE);
  await page.evaluate(inPage('base.noteBoxes()'));
  // Several frames between the noting and the judging, as a picture and a pass take in a played match.
  await page.waitForTimeout(120);
  const seen = await probe(page);
  await page.evaluate(inPage('base.forgetBoxes()'));
  return [...seen.coveredParts];
}

test('a part that a script moves is not a cover; the same part at rest is', async ({ page }) => {
  expect(await covered(page, true)).toEqual([]);
  const rest = await covered(page, false);
  expect(rest).toHaveLength(1);
  expect(rest[0]).toContain('lies over');
});
