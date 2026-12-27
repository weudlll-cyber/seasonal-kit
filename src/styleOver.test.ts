// @vitest-environment jsdom
/**
 * @file   src/styleOver.test.ts
 * @brief  Tests of styleOver: sets the declarations important, and gives the element back as it was.
 *
 * Responsibility: pins that each declaration is set with `!important`, that the old value and its priority come back,
 *                 that an inline `flex` shorthand comes back with its longhands, and that an element without a `style`
 *                 attribute has none again.
 * Source:         new in the kit (the rework of 2026-12-26, M3).
 */
import { describe, expect, it } from 'vitest';
import { styleOver } from './styleOver.js';

const div = (style?: string): HTMLElement => {
  const el = document.createElement('div');
  if (style !== undefined) el.setAttribute('style', style);
  return el;
};

describe('styleOver', () => {
  it('sets every declaration important', () => {
    const el = div();
    styleOver(el, [
      ['height', '10px'],
      ['min-height', '0'],
    ]);
    expect(el.style.getPropertyValue('height')).toBe('10px');
    expect(el.style.getPropertyPriority('height')).toBe('important');
    expect(el.style.getPropertyPriority('min-height')).toBe('important');
  });

  it('puts an old value back with its own priority, and removes what was not there', () => {
    const el = div('height: 5px !important; color: red');
    const back = styleOver(el, [
      ['height', '10px'],
      ['color', 'blue'],
      ['width', '3px'],
    ]);
    back();
    expect(el.style.getPropertyValue('height')).toBe('5px');
    expect(el.style.getPropertyPriority('height')).toBe('important');
    expect(el.style.getPropertyValue('color')).toBe('red');
    expect(el.style.getPropertyPriority('color')).toBe('');
    expect(el.style.getPropertyValue('width')).toBe('');
  });

  it('keeps an inline flex shorthand together with its longhands', () => {
    const el = div('flex: 2 1 10px');
    const back = styleOver(el, [['flex', '0 0 auto']]);
    expect(el.style.getPropertyValue('flex-grow')).toBe('0');
    back();
    expect(el.style.getPropertyValue('flex-grow')).toBe('2');
    expect(el.style.getPropertyValue('flex-basis')).toBe('10px');
  });

  it('leaves no style attribute on an element that had none, and keeps one that was there', () => {
    const bare = div();
    styleOver(bare, [['height', '1px']])();
    expect(bare.hasAttribute('style')).toBe(false);
    const styled = div('color: red');
    styleOver(styled, [['height', '1px']])();
    expect(styled.getAttribute('style')).toContain('color: red');
  });
});
