// @vitest-environment jsdom
/**
 * @file   src/react/help.test.tsx
 * @brief  The help: `checkHelp`, the "?" button, the panel over the play area, and the header's and bar's `help` prop (K262).
 *
 * Responsibility: `checkHelp` passes whole content and names every fault (a missing or empty required
 *                 section, an empty optional one, a bad paragraph, HTML); the "?" button has the name
 *                 "Help", opens the panel with the title and the sections in the kit's order and headings
 *                 (plain text only), moves the focus into it, closes with Close, the button and Escape and
 *                 gives the focus back; the game under it stays mounted with what was typed; the panel
 *                 takes the play area's place; the header and the bar show the button in their fixed
 *                 place from the one `help` prop and not without it.
 * Depends on:     vitest, jsdom, @testing-library/react
 * Source:         new in the kit (K262).
 */
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { AppHeader } from './AppHeader.js';
import { GameBar } from './GameBar.js';
import { HelpButton } from './HelpButton.js';
import { checkHelp, HELP_SECTIONS, type HelpContent } from './helpContent.js';
import { usePanels } from './usePanels.js';

beforeEach(() => {
  vi.stubGlobal('matchMedia', () => ({
    matches: false,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }));
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const HELP: HelpContent = {
  title: 'How to play Guess the Number',
  about: { paragraphs: ['Guess the secret number before the others do.'] },
  round: {
    paragraphs: ['A round opens after the countdown.'],
    list: ['Guess', 'Wait the cooldown'],
  },
  points: { list: ['The first correct guess wins', 'Ties share the place'] },
  controls: { paragraphs: ['Type a number and press Enter.'] },
  seasons: { paragraphs: ['Each season has one special.'] },
};

describe('checkHelp', () => {
  it('passes whole content, with or without the optional sections', () => {
    expect(() => {
      checkHelp(HELP);
    }).not.toThrow();
    const { seasons: _seasons, ...without } = HELP;
    expect(() => {
      checkHelp(without);
    }).not.toThrow();
  });

  it.each(HELP_SECTIONS.filter((s) => s.required))('fails when "$heading" is missing', (s) => {
    const { [s.key]: _gone, ...rest } = HELP as unknown as Record<string, unknown>;
    expect(() => {
      checkHelp(rest);
    }).toThrow(`"${s.heading}" is missing`);
  });

  it('fails on an empty section, an empty optional one, a blank paragraph and HTML', () => {
    expect(() => {
      checkHelp({ ...HELP, controls: {} });
    }).toThrow('"Controls" is empty');
    expect(() => {
      checkHelp({ ...HELP, controls: { paragraphs: [] } });
    }).toThrow('"Controls" is empty');
    expect(() => {
      checkHelp({ ...HELP, controls: { list: [' '] } });
    }).toThrow('"Controls", list item 1');
    expect(() => {
      checkHelp({ ...HELP, questions: {} });
    }).toThrow('"Questions" is empty');
    expect(() => {
      checkHelp({ ...HELP, about: { paragraphs: ['Use <b>bold</b>'] } });
    }).toThrow('holds HTML');
    expect(() => {
      checkHelp({ ...HELP, title: ' ' });
    }).toThrow('the title is empty');
    expect(() => {
      checkHelp(null);
    }).toThrow('not an object');
  });

  it('names every fault at once', () => {
    expect(() => {
      checkHelp({ title: 'x', about: {} });
    }).toThrow(
      /"What it is about" is empty.*"How a round goes" is missing.*"Points and winning" is missing.*"Controls" is missing/,
    );
  });
});

const helpButton = (): HTMLElement => screen.getByRole('button', { name: 'Help' });

// A game with something typed in it, and the help beside it.
function Page(): ReturnType<typeof HelpButton> {
  return (
    <div>
      <input aria-label="Guess" />
      <HelpButton content={HELP} />
    </div>
  );
}

describe('the help button and panel', () => {
  it('is closed to begin with, and opens the title and the sections in order, as plain text', () => {
    render(<Page />);
    expect(screen.queryByRole('dialog')).toBeNull();
    fireEvent.click(helpButton());
    const panel = screen.getByRole('dialog', { name: 'How to play Guess the Number' });
    expect(panel.getAttribute('aria-modal')).toBe('false');
    expect([...panel.querySelectorAll('h3')].map((h) => h.textContent)).toEqual([
      'What it is about',
      'How a round goes',
      'Points and winning',
      'Controls',
      'Seasons',
    ]);
    expect(panel.querySelectorAll('li')).toHaveLength(4);
    expect(helpButton().getAttribute('aria-expanded')).toBe('true');
    expect(helpButton().getAttribute('aria-controls')).toBe(panel.id);
  });

  it('shows markup as the text it is, and the title "Help" where none is given', () => {
    const odd = { ...HELP, about: { paragraphs: ['Press <Enter> now'] } } as HelpContent;
    const { title: _title, ...untitled } = odd;
    render(<HelpButton content={untitled} />);
    fireEvent.click(helpButton());
    expect(screen.getByRole('dialog', { name: 'Help' }).textContent).toContain('Press <Enter> now');
  });
});

describe('the help panel’s focus and place', () => {
  it('moves the focus into the panel, and Close gives it back to the button', () => {
    render(<Page />);
    fireEvent.click(helpButton());
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Close' }));
    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.activeElement).toBe(helpButton());
  });

  it('closes with Escape from inside it, and the focus goes back to the button', () => {
    render(<Page />);
    fireEvent.click(helpButton());
    fireEvent.keyDown(screen.getByRole('button', { name: 'Close' }), { key: 'Escape' });
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.activeElement).toBe(helpButton());
  });

  it('keeps the game under it mounted, with what was typed', () => {
    render(<Page />);
    const field = screen.getByLabelText<HTMLInputElement>('Guess');
    fireEvent.change(field, { target: { value: '42' } });
    fireEvent.click(helpButton());
    expect(screen.getByLabelText<HTMLInputElement>('Guess')).toBe(field);
    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(field.value).toBe('42');
  });
});

describe('the help panel’s place', () => {
  it('takes the place of the docked screen’s play area and gives it up on close', () => {
    document.body.insertAdjacentHTML('beforeend', '<div class="sk-docked-main"></div>');
    const area = document.querySelector('.sk-docked-main') as HTMLElement;
    area.getBoundingClientRect = () => ({ top: 60, left: 8, width: 700, height: 400 }) as DOMRect;
    render(<Page />);
    fireEvent.click(helpButton());
    const panel = screen.getByRole('dialog');
    expect(panel.hasAttribute('data-sk-over')).toBe(true);
    expect(panel.style.getPropertyValue('--sk-help-top')).toBe('60px');
    expect(panel.style.getPropertyValue('--sk-help-width')).toBe('700px');
    expect(panel.style.getPropertyValue('--sk-help-height')).toBe('400px');
    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    area.remove();
  });

  it('measures from the body’s own corner where the body is positioned', () => {
    document.body.style.position = 'relative';
    document.body.insertAdjacentHTML('beforeend', '<div class="sk-docked-main"></div>');
    const area = document.querySelector('.sk-docked-main') as HTMLElement;
    area.getBoundingClientRect = () => ({ top: 100, left: 30, width: 500, height: 300 }) as DOMRect;
    document.body.getBoundingClientRect = () => ({ top: 40, left: 10 }) as DOMRect;
    render(<Page />);
    fireEvent.click(helpButton());
    const panel = screen.getByRole('dialog');
    expect(panel.style.getPropertyValue('--sk-help-top')).toBe('60px');
    expect(panel.style.getPropertyValue('--sk-help-left')).toBe('20px');
    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    area.remove();
    document.body.style.position = '';
    Reflect.deleteProperty(document.body, 'getBoundingClientRect');
  });

  it('has no place of its own where no docked screen is on the page', () => {
    render(<Page />);
    fireEvent.click(helpButton());
    expect(screen.getByRole('dialog').hasAttribute('data-sk-over')).toBe(false);
  });
});

describe('the one `help` prop', () => {
  it('puts the button just before the theme toggle in the header, and only when given', () => {
    const base = {
      websiteMode: false,
      brand: { href: '#/', emblem: null, name: 'Game' },
      links: [],
      account: null,
      signIn: { href: '#/in' },
      closeKey: 'a',
    } as const;
    const { rerender } = render(<AppHeader {...base} />);
    expect(screen.queryByRole('button', { name: 'Help' })).toBeNull();
    rerender(<AppHeader {...base} help={HELP} />);
    const controls = document.querySelector('.sk-header-controls') as HTMLElement;
    const buttons = [...controls.querySelectorAll('button')];
    const at = buttons.indexOf(helpButton() as HTMLButtonElement);
    expect(at).toBeGreaterThan(-1);
    expect(buttons[at + 1]?.className).toContain('sk-theme');
  });

  it('puts the button last in the game bar, and only when given', () => {
    function Bar(p: { readonly help?: HelpContent }) {
      const panels = usePanels<'chat'>();
      const help = p.help === undefined ? {} : { help: p.help };
      return (
        <GameBar
          time={null}
          panels={panels}
          actions={[{ id: 'chat', icon: 'chat', label: 'Chat' }]}
          {...help}
        />
      );
    }
    const { rerender } = render(<Bar />);
    expect(screen.queryByRole('button', { name: 'Help' })).toBeNull();
    rerender(<Bar help={HELP} />);
    const buttons = [...document.querySelectorAll('.sk-bar-actions button')];
    expect(buttons.at(-1)).toBe(helpButton());
  });
});
