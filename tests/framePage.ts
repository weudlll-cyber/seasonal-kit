/**
 * @file   tests/framePage.ts
 * @brief  Test helper: run a page of the stand-in's chat or call frame in jsdom and send it a
 *         message, as its host would.
 *
 * Responsibility: `openFramePage(html, address)` loads the page with its script running, as a frame
 *                 whose host is `HOST_ORIGIN`; `tellFrame(dom, data)` delivers one host message that
 *                 passes the page's own origin and source checks. The tests then read the label
 *                 and the `data-sk-*` attributes the page wrote, which is what a person sees, not
 *                 the wording of its script. The page's constructed stylesheet is a browser
 *                 feature jsdom lacks; its error is ignored here (the look is measured in a
 *                 browser: showcase/dock-call.spec.ts). jsdom ships no types and the kit adds no
 *                 types package for one helper, so the two members used are typed here.
 * Depends on:     jsdom (through createRequire)
 * Source:         new in the kit; used by src/testing/standInFrames.test.ts and
 *                 websiteStandIn.test.ts.
 */
import { createRequire } from 'node:module';

export const HOST_ORIGIN = 'https://host.example';

interface FrameWindow {
  readonly document: Document;
  readonly MessageEvent: typeof MessageEvent;
  dispatchEvent(event: Event): boolean;
}
export interface FrameDom {
  readonly window: FrameWindow;
}
interface JsdomModule {
  readonly JSDOM: new (html: string, options: object) => FrameDom;
  readonly VirtualConsole: new () => object;
}

const { JSDOM, VirtualConsole } = createRequire(import.meta.url)('jsdom') as JsdomModule;

export function openFramePage(html: string, address: string): FrameDom {
  return new JSDOM(html, {
    url: address,
    referrer: `${HOST_ORIGIN}/`,
    runScripts: 'dangerously',
    virtualConsole: new VirtualConsole(),
  });
}

export function tellFrame(dom: FrameDom, data: Record<string, unknown>): void {
  const { window } = dom;
  window.dispatchEvent(
    new window.MessageEvent('message', { data, origin: HOST_ORIGIN, source: window as never }),
  );
}
