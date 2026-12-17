/**
 * @file   src/barFit.ts
 * @brief  What the game bar tells the page: its foot, and one row where its buttons' words are too many
 *         (v0.65.0, BACKLOG 151 and 152).
 *
 * Responsibility: `watchBar(bar)` keeps `--sk-bar-bottom` on `<html>`: how far down the page the bar
 *                 reaches, in px, so a game's sheet under it takes the height that is left
 *                 (`calc(var(--sk-visible-height, 100dvh) - var(--sk-bar-bottom, 0px))`). Where the bar's
 *                 parts stand on more than one row it marks the bar `data-sk-compact` (../css/bar.css:
 *                 the buttons show their icons alone, their words still read out) and takes the mark off
 *                 where that helps nothing. It looks again after a resize of the bar or the window and new
 *                 content; the returned function stops it.
 * Depends on:     nothing
 * Used by:        ./react/GameBar
 * Source:         new in the kit.
 */
export declare function watchBar(bar: HTMLElement): () => void;
