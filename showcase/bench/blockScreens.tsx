/**
 * @file   showcase/bench/blockScreens.tsx
 * @brief  The screens of the kit's own game blocks, by the name their recordings give them (K322, K323, K324).
 *
 * Responsibility: `BLOCK_MOUNTS` maps a recording's `screen` (`block-panel`, `block-ranking`, `block-podium`) to its mount,
 *                 the contract a game meets as well (`ScreenMount`, src/testing/recording.ts): the recording in, the element out.
 *                 One recording holds one form of a block and the few numbers it needs (`panel-<form>.json`, ../recordings);
 *                 a prop that is missing or not of its kind is an error that names it. ./BenchScreen puts what a mount
 *                 draws into a fitted frame or onto a plain page (./BlockFrame), and `../blockSix.spec.ts` draws every
 *                 recording in both at the six scales and two root fonts. Never shipped.
 * Depends on:     ../BlocksPanel, ../BlocksRanking, ../BlocksPodium, ./benchScreens, ../../src/testing/recording
 * Used by:        ./BenchScreen.tsx
 * Source:         new in the kit (K322).
 */
import type { ReactElement } from 'react';

import type { ScreenMount } from '../../src/testing/recording.js';
import { PANEL_FORMS, PanelForm } from '../BlocksPanel.js';
import { PODIUM_FORMS, PodiumForm } from '../BlocksPodium.js';
import { RANKING_FORMS, RankingForm } from '../BlocksRanking.js';
import { num, oneOf } from './benchScreens.js';

export const BLOCK_MOUNTS: Readonly<Record<string, ScreenMount<ReactElement>>> = {
  'block-panel': (r) => (
    <PanelForm
      form={oneOf(r.props, 'form', PANEL_FORMS)}
      rows={num(r.props, 'rows')}
      own={num(r.props, 'own')}
    />
  ),
  'block-podium': (r) => (
    <PodiumForm
      form={oneOf(r.props, 'form', PODIUM_FORMS)}
      rows={num(r.props, 'rows')}
      own={num(r.props, 'own')}
    />
  ),
  'block-ranking': (r) => (
    <RankingForm
      form={oneOf(r.props, 'form', RANKING_FORMS)}
      rows={num(r.props, 'rows')}
      own={num(r.props, 'own')}
    />
  ),
};
