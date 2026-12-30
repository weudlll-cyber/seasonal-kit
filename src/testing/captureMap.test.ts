/**
 * @file   src/testing/captureMap.test.ts
 * @brief  The map from changed source files to the screens that show them.
 *
 * Responsibility: a file a glob names takes only that entry's screens; `*` stays in one folder and `**`
 *                 crosses folders; an entry with no screens says a file shows nothing; a changed file no entry
 *                 names asks for every screen and is listed as unmapped; a screen name the map does not
 *                 know is an error; paths are read as git prints them or with backslashes.
 * Depends on:     vitest, ./captureMap
 * Source:         new in the kit (test tools, step 2).
 */
import { describe, expect, it } from 'vitest';

import { screensFor, type MapEntry } from './captureMap.js';

const ALL = ['start', 'result', 'blocks', 'strip'];
const MAP: readonly MapEntry[] = [
  { files: ['css/frames*.css', 'src/react/Result*.tsx'], screens: ['result'] },
  { files: ['css/dock/**'], screens: ['start', 'result', 'strip'] },
  { files: ['src/blocks/**/*.tsx'], screens: ['blocks'] },
  { files: ['docs/**', 'tests/**', '*.md'], screens: [] },
];

describe('screensFor', () => {
  it('takes only the screens a changed file is mapped to', () => {
    expect(screensFor(MAP, ['css/frames-base.css'], ALL)).toEqual({
      screens: ['result'],
      unmapped: [],
    });
  });

  it('joins the screens of several files, in the order of the list', () => {
    const choice = screensFor(MAP, ['src/blocks/a/B.tsx', 'css/frames.css'], ALL);
    expect(choice.screens).toEqual(['result', 'blocks']);
  });

  it('lets ** cross folders and * stay in one', () => {
    expect(screensFor(MAP, ['css/dock/deep/er.css'], ALL).screens).toEqual([
      'start',
      'result',
      'strip',
    ]);
    // `css/frames*.css` does not reach into a folder.
    expect(screensFor(MAP, ['css/frames/x.css'], ALL).unmapped).toEqual(['css/frames/x.css']);
  });

  it('takes nothing for files an entry says show nothing', () => {
    expect(screensFor(MAP, ['docs/a/b.md', 'README.md', 'tests/x.test.ts'], ALL)).toEqual({
      screens: [],
      unmapped: [],
    });
  });

  it('takes every screen when a changed file is in no entry, and lists it', () => {
    const choice = screensFor(MAP, ['css/frames.css', 'src/new/thing.ts'], ALL);
    expect(choice).toEqual({ screens: ALL, unmapped: ['src/new/thing.ts'] });
  });

  it('reads backslashes and a leading ./ as git paths', () => {
    expect(screensFor(MAP, ['.\\css\\frames.css'], ALL).screens).toEqual(['result']);
    expect(screensFor(MAP, ['./css/frames.css'], ALL).screens).toEqual(['result']);
  });

  it('refuses a map that names a screen the list does not have', () => {
    expect(() => screensFor([{ files: ['a'], screens: ['nope'] }], ['a'], ALL)).toThrow(/nope/);
  });

  it('takes nothing where nothing changed', () => {
    expect(screensFor(MAP, [], ALL)).toEqual({ screens: [], unmapped: [] });
  });
});
