/**
 * @file   showcase/main.tsx
 * @brief  The showcase's entry: the kit's CSS, the theme from `?theme=`, and the page.
 *
 * Responsibility: imports every kit stylesheet as a game does, sets `?theme=light|dark` on
 *                 <html> before the first render (without it the early script's rule applies,
 *                 through the toggle), and renders ./Showcase, the result instead of the start
 *                 card with `?screen=result`, or one of ./Fixtures' whole screens
 *                 (`places`, `full-header`, `strip`), ./LargeText's (`bar`, `card`, `round`, `panel`),
 *                 ./SharedScreen (`shared`, `standalone=1`), ./ScrollScreen (`scroll-box`),
 *                 ./WholeRowsScreen (`whole-rows`, K173) or ./FigureScreen (`figures`, the player
 *                 figure, K153) or ./DrawScreen (`draw`, K197) or ./BlocksScreen (`blocks`, the base blocks, K262).
 * Source:         new in the kit.
 */
import '../css/tokens.css';
import '../css/fonts.css';
import '../css/motion.css';
import '../css/shell.css';
import '../css/fit.css';
import '../css/dock.css';
import '../css/frames.css';
import '../css/bar.css';
import '../css/call.css';
import '../css/header.css';
import '../css/steps.css';
import '../css/components.css';
import '../css/scroll-box.css';
import '../css/seasons.css';
import '../css/ball.css';
import '../css/plain.css';
import './showcase.css';

import type { ReactElement } from 'react';
import { createRoot } from 'react-dom/client';

import { applyTheme, resolveTheme, storeTheme } from '../src/theme.js';
import { BlocksScreen } from './BlocksScreen.js';
import { FigureScreen } from './FigureScreen.js';
import { CasesRoleHeader, FullHeader, LowStrip, Places } from './Fixtures.js';
import { DrawScreen } from './DrawScreen.js';
import { LARGE_SCREENS } from './LargeText.js';
import { NamesScreen } from './NamesScreen.js';
import { PlainScreen } from './PlainScreen.js';
import { ScrollScreen } from './ScrollScreen.js';
import { SharedScreen } from './SharedScreen.js';
import { Showcase } from './Showcase.js';
import { ContentBoxScreen } from './ContentBoxScreen.js';
import { LeastLineScreen } from './LeastLineScreen.js';
import { ListRestScreen } from './ListRestScreen.js';
import { OwnPinFitsScreen } from './OwnPinFitsScreen.js';
import { PaddedScreen } from './PaddedScreen.js';
import { OwnPinScreen } from './OwnPinScreen.js';
import { PageFit } from './PageFit.js';
import { WholeRowsScreen } from './WholeRowsScreen.js';

const params = new URLSearchParams(window.location.search);
const theme = params.get('theme');
// The toggle starts from the stored choice, so the page's theme is stored first.
if (theme === 'light' || theme === 'dark') storeTheme(theme);

// The screens that take nothing from the address.
const BARE_SCREENS: Readonly<Record<string, () => ReactElement>> = {
  'scroll-box': ScrollScreen,
  'whole-rows': WholeRowsScreen,
  plain: PlainScreen,
  names: NamesScreen,
  'least-line': LeastLineScreen,
  'list-rest': ListRestScreen,
  'content-box': ContentBoxScreen,
  'own-pin': OwnPinScreen,
  'own-pin-fits': OwnPinFitsScreen,
  'scroll-box-padded': PaddedScreen,
  'page-fit': PageFit,
  draw: DrawScreen,
  blocks: BlocksScreen,
};

// A whole screen of its own (./Fixtures.tsx), or the showcase page.
function page(screen: string | null): ReactElement {
  if (screen === 'places') return <Places dense={params.get('dense') === '1'} />;
  if (screen === 'full-header') return <FullHeader />;
  if (screen === 'strip') return <LowStrip />;
  if (screen === 'cases-header') return <CasesRoleHeader role={params.get('role') ?? 'player'} />;
  const Bare = screen === null ? undefined : BARE_SCREENS[screen];
  if (Bare !== undefined) return <Bare />;
  if (screen === 'figures') {
    // No header applies the theme here: the figures are checked on both grounds.
    applyTheme(resolveTheme());
    return <FigureScreen />;
  }
  if (screen === 'shared') return <SharedScreen website={params.get('standalone') !== '1'} />;
  const Large = screen === null ? undefined : LARGE_SCREENS[screen];
  if (Large !== undefined) return <Large />;
  return <Showcase result={screen === 'result'} />;
}

const root = document.getElementById('root');
if (root !== null) createRoot(root).render(page(params.get('screen')));
