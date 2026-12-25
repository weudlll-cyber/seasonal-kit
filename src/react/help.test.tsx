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
 *                 opens in the docked screen's overlay layer (the content's place by CSS, nothing measured), the strip and the call outside it, and in the body with no docked screen; the header and the bar show the button in their fixed
 *                 place from the one `help` prop and not without it.
 * Depends on:     vitest, jsdom, @testing-library/react
 * Source:         new in the kit (K262).
 */
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import type { ReactElement } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { AppHeader } from './AppHeader.js';
import { DockedScreen } from './DockedScreen.js';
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

  it('finds a tag by its start and a later `>`, and no text without both, however long', () => {
    const about = (text: string): HelpContent => ({ ...HELP, about: { paragraphs: [text] } });
    expect(() => {
      checkHelp(about('A number a < b and 5 > 3 are plain text'));
    }).not.toThrow();
    expect(() => {
      checkHelp(about('Open <a href=x>here'));
    }).toThrow('holds HTML');
    expect(() => {
      checkHelp(about('</p>'));
    }).toThrow('holds HTML');
    // Text of many `<a` and no `>` is no tag, and is checked in one pass (a rescan from every `<` was quadratic).
    const long = '<a'.repeat(200_000);
    const began = Date.now();
    expect(() => {
      checkHelp(about(long));
    }).not.toThrow();
    expect(Date.now() - began).toBeLessThan(1000);
    expect(() => {
      checkHelp(about(`${long}>`));
    }).toThrow('holds HTML');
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

// A game's page: the bar's button in the header, the docked screen with its strip and a call below.
function Docked(): ReactElement {
  return (
    <div>
      <HelpButton content={HELP} />
      <DockedScreen chat={<p>Room</p>} bar="line" callId={7}>
        <input aria-label="Guess" />
      </DockedScreen>
    </div>
  );
}

describe('the help panel’s place in a docked screen', () => {
  it('opens in the docked screen’s overlay layer, in the content box’s wrapper, and sets no size', () => {
    render(<Docked />);
    fireEvent.click(helpButton());
    const panel = screen.getByRole('dialog');
    const layer = panel.parentElement as HTMLElement;
    expect(layer.className).toBe('sk-docked-layer');
    const wrapper = layer.parentElement as HTMLElement;
    expect(wrapper.className).toBe('sk-docked-content');
    // The wrapper holds the content's box and the layer, the box first.
    expect([...wrapper.children].map((c) => c.className)).toEqual([
      'sk-docked-main sk-scroll-box',
      'sk-docked-layer',
    ]);
    // Nothing is measured: no style of the panel's own, no mark.
    expect(panel.hasAttribute('style')).toBe(false);
    expect(panel.parentElement).not.toBe(document.body);
  });

  it('leaves the chat strip and the call slot outside the panel and its wrapper', () => {
    render(<Docked />);
    fireEvent.click(helpButton());
    const panel = screen.getByRole('dialog');
    const wrapper = document.querySelector('.sk-docked-content') as HTMLElement;
    const dock = document.querySelector('.sk-chat-dock') as HTMLElement;
    const call = screen.getByTestId('call-slot');
    for (const part of [dock, call]) {
      expect(panel.contains(part)).toBe(false);
      expect(wrapper.contains(part)).toBe(false);
      expect(dock.contains(part) || part === dock).toBe(true);
    }
    expect(screen.getByText('Room')).toBeTruthy();
  });

  it('keeps the game under the panel mounted, and takes the panel out of the layer on close', () => {
    render(<Docked />);
    const field = screen.getByLabelText<HTMLInputElement>('Guess');
    fireEvent.change(field, { target: { value: '7' } });
    fireEvent.click(helpButton());
    expect(screen.getByLabelText<HTMLInputElement>('Guess')).toBe(field);
    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(document.querySelector('.sk-docked-layer')?.childElementCount).toBe(0);
    expect(field.value).toBe('7');
  });
});

describe('the help panel’s place elsewhere', () => {
  it('opens in the body where no docked screen is on the page, again with no size of its own', () => {
    render(<Page />);
    fireEvent.click(helpButton());
    const panel = screen.getByRole('dialog');
    expect(document.querySelector('.sk-docked-layer')).toBeNull();
    expect(panel.parentElement).toBe(document.body);
    expect(panel.hasAttribute('style')).toBe(false);
  });

  it('opens in the layer of a docked screen without a chat as well', () => {
    render(
      <div>
        <HelpButton content={HELP} />
        <DockedScreen withoutChat>result</DockedScreen>
      </div>,
    );
    fireEvent.click(helpButton());
    expect(screen.getByRole('dialog').parentElement?.className).toBe('sk-docked-layer');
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
