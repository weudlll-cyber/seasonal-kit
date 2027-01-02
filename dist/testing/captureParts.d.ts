/**
 * @file   src/testing/captureParts.ts
 * @brief  The marked parts of a page and where they are in its picture (picture review, K379).
 *
 * Responsibility: `partsOf(page)` lists the elements that carry a test id (`data-testid`) or one of the kit's
 *                 marks (`data-sk-part`, `data-sk-block`), each with its name and its box in picture pixels
 *                 (the box in the window times the device pixel ratio, cut to the window). The name is the test
 *                 id, else `part:<value>`, else `block:<value>`. `capture` writes them into the take's entry,
 *                 so the review can name the part of the screen under a change; an element that is not shown
 *                 or has no area is left out, and at most `MOST` are kept (the largest).
 * Depends on:     playwright (`Page`)
 * Source:         new in the kit (picture review, K379).
 */
import type { Page } from '@playwright/test';
import type { Part } from './captureTake.js';
export declare function partsOf(page: Page): Promise<Part[]>;
