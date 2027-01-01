/**
 * @file   tests/leakParts.tsx
 * @brief  Test helper: every part of `@seasonal/kit/react`, each with only the props it needs, for the
 *         leak test.
 *
 * Responsibility: `components` and `hooks` are the table src/react/leaks.test.tsx mounts and unmounts,
 *                 one row a part, named by the part's own name first (a note after it, as "AppHeader
 *                 (folding)", says which form). The test fails when an export of the entry is in
 *                 neither table, so a part added later is mounted here. The ref hooks are given a
 *                 `div`, the one place they are at work.
 * Depends on:     react, vitest, ../src/react/index
 * Source:         new in the kit (night audit 2026-11-25, piece 3); moved out of
 *                 src/react/leaks.test.tsx and widened to every exported part (audit 07-11).
 */
import { useRef, type ReactElement, type RefCallback } from 'react';
import { vi } from 'vitest';

import {
  ActionButton,
  ActionMessage,
  AppHeader,
  BackLink,
  BackToCall,
  Ball,
  Banner,
  ConfirmButton,
  DockedScreen,
  FieldMessage,
  Figure,
  GameBar,
  HELP_SECTIONS,
  HelpButton,
  HelpPanel,
  LoadState,
  Panel,
  Podium,
  Ranking,
  CrashBoundary,
  CrashScreen,
  OriginChatFrame,
  PhaseStrip,
  ResultFrame,
  ScrollBox,
  SeasonIcon,
  StartCard,
  StepBadges,
  TestBadge,
  TestRoundSwitch,
  TestersOnlyNotice,
  ThemeToggle,
  WebsiteChatFrame,
  checkHelp,
  sentenceOf,
  useAction,
  useApiGet,
  useApiGetRetry,
  useConfirm,
  useCountdown,
  useDisclosure,
  useDockArrivals,
  useDockSight,
  useDockView,
  useDrawingBox,
  useFocusMode,
  useFullscreen,
  useLeastRows,
  useLoad,
  usePanels,
  usePinFit,
  useScrollTabStop,
  useShownTheme,
  useTheme,
} from '../src/react/index.js';
import { useFitScale } from '../src/react/useFitScale.js';

const base = { signature: 'a' } as const;
const HELP = {
  about: { paragraphs: ['A game.'] },
  round: { paragraphs: ['A round.'] },
  points: { paragraphs: ['Points.'] },
  controls: { paragraphs: ['Click.'] },
} as const;
const header = {
  websiteMode: true,
  brand: { href: '#/', emblem: <span />, name: 'Game' },
  links: [{ href: '#/', label: 'Play', active: true }],
  account: { name: 'Ana', role: 'host', href: '#/a', onSignOut: () => undefined },
  signIn: { href: '#/in' },
  closeKey: 'k',
} as const;

function Bar(): ReactElement {
  const panels = usePanels<'chat'>();
  return (
    <GameBar time={null} actions={[{ id: 'chat', icon: 'chat', label: 'Chat' }]} panels={panels} />
  );
}

function Fitted(): ReactElement {
  const ref = useFitScale<HTMLDivElement>('a', false);
  return <div ref={ref} />;
}

function Fullscreener(): ReactElement {
  const target = useRef<HTMLDivElement>(null);
  useFullscreen(target);
  return <div ref={target} />;
}

// A hook that gives a ref callback is only at work on an element it is given: this gives one.
function Boxed(p: { readonly use: () => RefCallback<HTMLDivElement> }): ReactElement {
  return <div ref={p.use()} />;
}
function Drawn(): ReactElement {
  return <div ref={useDrawingBox({ least: 100 }).ref} />;
}
function Pinned(): ReactElement {
  return <div ref={usePinFit().ref} />;
}

// A phone-wide window, and a browser that can go full screen: where those parts listen at all.
function phone(): void {
  vi.stubGlobal('innerWidth', 390);
}
function supportFullscreen(): void {
  Object.defineProperty(document, 'fullscreenEnabled', { value: true, configurable: true });
  Object.defineProperty(document.documentElement, 'requestFullscreen', {
    value: () => Promise.resolve(),
    configurable: true,
  });
}

export const components: [string, () => ReactElement][] = [
  ['AppHeader (folding)', () => <AppHeader {...header} foldBelow={960} />],
  ['AppHeader signed out', () => <AppHeader {...header} account={null} websiteMode={false} />],
  ['BackLink', () => <BackLink websiteMode />],
  ['ThemeToggle', () => <ThemeToggle />],
  ['GameBar', () => <Bar />],
  ['PhaseStrip', () => <PhaseStrip parts={[]} at={null} label="Phases" />],
  [
    'StartCard (refit after fonts)',
    () => <StartCard {...base} season={null} title="T" opensIn={3} />,
  ],
  ['ResultFrame (fitted)', () => <ResultFrame {...base} headline="H" placings={<ol />} fitted />],
  [
    'DockedScreen with a chat',
    () => {
      phone();
      return (
        <DockedScreen chat={<p>chat</p>} bar="line" callId={null}>
          <p>x</p>
        </DockedScreen>
      );
    },
  ],
  [
    'DockedScreen without a chat',
    () => (
      <DockedScreen withoutChat>
        <p>x</p>
      </DockedScreen>
    ),
  ],
  ['WebsiteChatFrame', () => <WebsiteChatFrame room="mini-games" />],
  ['OriginChatFrame', () => <OriginChatFrame origin="http://localhost:5380" room="mini-games" />],
  ['useFitScale', () => <Fitted />],
  ['ScrollBox (least rows)', () => <ScrollBox leastRows={3}>x</ScrollBox>],
  ['useScrollTabStop', () => <Boxed use={() => useScrollTabStop()} />],
  ['useLeastRows', () => <Boxed use={() => useLeastRows(3)} />],
  ['useDrawingBox', () => <Drawn />],
  ['usePinFit', () => <Pinned />],
  // The base blocks (K263): each mounted in a form that runs its effects.
  ['ActionButton', () => <ActionButton action={() => Promise.resolve()}>Go</ActionButton>],
  ['ActionMessage', () => <ActionMessage tone="info">Done</ActionMessage>],
  ['FieldMessage', () => <FieldMessage id="m">Wrong</FieldMessage>],
  ['Banner', () => <Banner tone="info">Hello</Banner>],
  [
    'ConfirmButton',
    () => (
      <ConfirmButton
        label="Delete"
        question="Delete it?"
        confirmLabel="Delete"
        action={() => Promise.resolve()}
      />
    ),
  ],
  ['LoadState', () => <LoadState status="loading" />],
  [
    'Podium',
    () => <Podium label="Winners" placed={[{ key: 'a', place: 1, name: 'Ada' }]} own="a" />,
  ],
  [
    'Ranking',
    () => (
      <Ranking
        rows={[{ key: 'a', place: 1 }]}
        own="a"
        label="Standings"
        renderRow={() => 'x'}
        more={{ label: 'More', onMore: () => undefined }}
      />
    ),
  ],
  [
    'Panel',
    () => (
      <Panel title="Standings" level={2} aside="3" foot="x" leastRows={3}>
        x
      </Panel>
    ),
  ],
  ['CrashScreen', () => <CrashScreen foot="build 1" />],
  [
    'CrashBoundary',
    () => (
      <CrashBoundary>
        <p>page</p>
      </CrashBoundary>
    ),
  ],
  ['HelpButton', () => <HelpButton content={HELP} />],
  [
    'HelpPanel',
    () => {
      // It moves focus to its Close button on opening; jsdom answers a focus with frame timers of
      // its own, which are not the part's.
      vi.spyOn(HTMLElement.prototype, 'focus').mockImplementation(() => undefined);
      return <HelpPanel content={HELP} onClose={() => undefined} />;
    },
  ],
  // Parts that draw and listen to nothing: mounted all the same, so one that later does fails here.
  ['Ball', () => <Ball name="five" label="5" />],
  ['SeasonIcon', () => <SeasonIcon season="winter" size={16} />],
  ['Figure', () => <Figure fallbackSeed="a" name="Ana" size={40} />],
  ['StepBadges', () => <StepBadges steps={[]} />],
  ['BackToCall', () => <BackToCall callId={7} />],
  ['TestBadge', () => <TestBadge />],
  ['TestersOnlyNotice', () => <TestersOnlyNotice />],
  ['TestRoundSwitch', () => <TestRoundSwitch checked={false} onChange={() => undefined} />],
  [
    'useFullscreen',
    () => {
      supportFullscreen();
      return <Fullscreener />;
    },
  ],
];

export const hooks: [string, () => unknown][] = [
  ['useDisclosure', () => useDisclosure()],
  ['useDockArrivals', () => useDockArrivals()],
  ['useDockSight', () => useDockSight()],
  ['useDockView', () => useDockView()],
  [
    'useFocusMode',
    () => {
      useFocusMode();
    },
  ],
  ['usePanels', () => usePanels()],
  ['useShownTheme', () => useShownTheme()],
  ['useTheme', () => useTheme()],
  ['useCountdown', () => useCountdown(Date.now() + 5_000, 0)],
  ['useApiGet', () => useApiGet(() => new Promise(() => undefined), '/x')],
  ['useApiGetRetry', () => useApiGetRetry(() => new Promise(() => undefined), '/x')],
  ['useAction', () => useAction()],
  ['useConfirm', () => useConfirm()],
  ['useLoad', () => useLoad(() => new Promise(() => undefined))],
  // Plain functions and data: nothing to mount, so they are called, and a part that later listens
  // to something is no longer one of them.
  [
    'sentenceOf',
    () => {
      sentenceOf(new Error('x'));
    },
  ],
  [
    'checkHelp',
    () => {
      checkHelp(HELP);
    },
  ],
  ['HELP_SECTIONS', () => HELP_SECTIONS.length],
];
