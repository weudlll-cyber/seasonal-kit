/**
 * @file   showcase/main.tsx
 * @brief  The showcase's entry: the kit's CSS, the theme from `?theme=`, and the page.
 *
 * Responsibility: imports every kit stylesheet as a game does, sets `?theme=light|dark` on
 *                 <html> before the first render (without it the early script's rule applies,
 *                 through the toggle), and renders ./Showcase, the result instead of the start
 *                 card with `?screen=result`, or the whole screen `?screen=` names in `SCREENS`:
 *                 ./Fixtures' (`places`, `full-header`, `strip`, `role-header`), ./LargeText's (`bar`,
 *                 `card`, `round`, `panel`), ./SharedScreen (`shared`, `standalone=1`), ./FigureScreen
 *                 (`figures`, the player figure, K153), ./DrawScreen (`draw`, K197) and the plain
 *                 ones of ./ScrollScreen (`scroll-box`), ./PlainScreen (`plain`), ./NamesScreen
 *                 (`names`), ./ContentBoxScreen (`content-box`), ./PaddedScreen (`scroll-box-padded`),
 *                 ./PageFit (`page-fit`), ./BlocksScreen (`blocks`, the base blocks, K263) and ./FootScreen
 *                 (`foot`, the boxes of the v0.68.0 foot and own-row faults, K275) and ./TwoRootsScreen (`two-roots`, two
 *                 fitted roots on one page, K293) and ./DockFootScreen (`dock-foot`, a list reaching below the docked column, K294) and ./TableOwnScreen (`table-own`, a held own table row) and ./OwnOpenedScreen (`own-opened`, an own row held against a scroller around its box, K302) and ./ReachScreen (`reach`, a held own row over the row under its plate, K318) and ./FitWatchScreen (`fit-watch`, a fitted screen under a clock, in a box that scrolls, K320) and ./CrashShowcase (`crash`, the crash screen, K299) and ./bench/BenchScreen (`bench`, a screen drawn from a recording, `?screen=bench&recording=<name>`, K308) and ./bench/fixtureGame (`fixture-game`, the game the recorder's proof plays, K319).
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
import { FootScreen } from './FootScreen.js';
import { GrowthScreen } from './GrowthScreen.js';
import { FullHeader, LowStrip, Places, RoleHeader } from './Fixtures.js';
import { DrawScreen } from './DrawScreen.js';
import { LARGE_SCREENS } from './LargeText.js';
import { OTHER_PAGES } from './OtherPages.js';
import { NamesScreen } from './NamesScreen.js';
import { PlainScreen } from './PlainScreen.js';
import { ScrollScreen } from './ScrollScreen.js';
import { SharedScreen } from './SharedScreen.js';
import { Showcase } from './Showcase.js';
import { ContentBoxScreen } from './ContentBoxScreen.js';
import { PaddedScreen } from './PaddedScreen.js';
import { PageFit } from './PageFit.js';
import { DockFootScreen } from './DockFootScreen.js';
import { TwoRootsScreen } from './TwoRootsScreen.js';
import { TableOwnScreen } from './TableOwnScreen.js';
import { CrashShowcase } from './CrashShowcase.js';
import { OwnOpenedScreen } from './OwnOpenedScreen.js';
import { FitWatchScreen } from './FitWatchScreen.js';
import { ReachScreen } from './ReachScreen.js';
import { BenchScreen } from './bench/BenchScreen.js';
import { FixtureGame } from './bench/fixtureGame.js';

const params = new URLSearchParams(window.location.search);
const theme = params.get('theme');
// The toggle starts from the stored choice, so the page's theme is stored first.
if (theme === 'light' || theme === 'dark') storeTheme(theme);

// Every whole screen by its `?screen=` name; the ones that read the address do it here.
const SCREENS: Readonly<Record<string, () => ReactElement>> = {
  'scroll-box': ScrollScreen,
  plain: PlainScreen,
  names: NamesScreen,
  'content-box': ContentBoxScreen,
  'scroll-box-padded': PaddedScreen,
  'page-fit': PageFit,
  draw: DrawScreen,
  blocks: BlocksScreen,
  foot: FootScreen,
  growth: GrowthScreen,
  'dock-foot': DockFootScreen,
  'two-roots': TwoRootsScreen,
  'table-own': TableOwnScreen,
  crash: () => {
    // No header applies the theme here: a page that crashed has none (a game's early script does it).
    applyTheme(resolveTheme());
    return <CrashShowcase />;
  },
  'own-opened': OwnOpenedScreen,
  reach: ReachScreen,
  'fit-watch': FitWatchScreen,
  bench: BenchScreen,
  'fixture-game': FixtureGame,
  'full-header': FullHeader,
  strip: LowStrip,
  places: () => <Places dense={params.get('dense') === '1'} />,
  'role-header': () => <RoleHeader role={params.get('role') ?? 'player'} />,
  shared: () => <SharedScreen website={params.get('standalone') !== '1'} />,
  figures: () => {
    // No header applies the theme here: the figures are checked on both grounds.
    applyTheme(resolveTheme());
    return <FigureScreen />;
  },
  ...LARGE_SCREENS,
  ...OTHER_PAGES,
};

// A whole screen of its own, or the showcase page.
function page(screen: string | null): ReactElement {
  const Screen = screen === null ? undefined : SCREENS[screen];
  return Screen === undefined ? <Showcase result={screen === 'result'} /> : <Screen />;
}

const root = document.getElementById('root');
if (root !== null) createRoot(root).render(page(params.get('screen')));
