/**
 * @file   src/testing/standInFrames.ts
 * @brief  The stand-in website's chat and call frames, and the page that embeds one for a test.
 *
 * Responsibility: `/embed/chat?room=…` and `/embed/call/<id>` answer small pages that speak the
 *                 website's postMessage contract: on load they send `ready` to their parent (to its
 *                 origin only, never `*`), they act only on messages of their own host source from
 *                 that origin and window, and they keep what they received in
 *                 `window.received`. A browser test makes the frame say anything else with
 *                 `window.say(type, fields)` (an unread count, a call that ended). The messages
 *                 and their fields are `FRAME_MESSAGES`, which the contract test reads (the chat's
 *                 `view` is a message to it, which it records: since v0.58.0). A frame
 *                 shows the `room` and `theme` of its address, also as `data-sk-room` and
 *                 `data-sk-theme` (since v0.36.0). Since v0.54.0 it also follows that theme: a dark
 *                 one has a dark ground and light text (`auto` follows the browser), and its label
 *                 says the theme it shows now, also after the page sent a `theme` message (the
 *                 call's address names the theme once). `/embed/call/shared` is the shared call's view
 *                 with nothing shared (since v0.37.0): it says no `ready` until the test does.
 * Depends on:     nothing
 * Source:         new in the kit (K74), after the games' chat stubs (seasonal-mini-games and
 *                 seasonal-cases e2e/websiteStub.ts).
 * Spec:           website docs/EMBED.md "The postMessage API" and docs/GAME-INTEGRATION.md §9 at
 *                 cc743b9; "The shared call" at f8f2cdf
 */
export const FRAME_MESSAGES = {
  chat: {
    source: 'seasonal-chat',
    host: 'seasonal-chat-host',
    // EMBED.md "From the chat".
    ready: { type: 'ready', room: 'mini-games', signedIn: true },
    unread: { type: 'unread', room: 'mini-games', count: 3 },
    resize: { type: 'resize', height: 480 },
    // What the host page sends the chat (EMBED.md "To the chat"; `view` since v0.58.0, K160): the stand-in
    // keeps it in `window.received` like every host message, for a test to read.
    view: { type: 'view', view: 'open' },
  },
  call: {
    source: 'seasonal-call',
    host: 'seasonal-call-host',
    // GAME-INTEGRATION.md §9 "From the view".
    ready: { type: 'ready', call: 7, status: 'live', signedIn: true },
    live: { type: 'live', listening: true },
    ended: { type: 'ended', reason: 'ended' },
    speaking: { type: 'speaking', active: true },
    resize: { type: 'resize', mode: 'picture', width: 338, height: 190 },
    error: { type: 'error', code: 'call_full' },
  },
} as const;

type Frame = keyof typeof FRAME_MESSAGES;

// A string safe inside a <script>: JSON, with "<" written as its escape.
const literal = (value: unknown): string => JSON.stringify(value).replaceAll('<', '\\u003c');

// `ready` null: the page says nothing on load.
export function framePage(frame: Frame, ready: Readonly<Record<string, unknown>> | null): string {
  const { source, host } = FRAME_MESSAGES[frame];
  return `<!doctype html><meta charset="utf-8"><title>${frame} (stand-in)</title>
<style>
  /* The stand-in follows the theme its page shows (since v0.54.0): light unless told otherwise. */
  html { color-scheme: light; background: #ffffff; color: #14171c; }
  html[data-sk-theme='dark'] { color-scheme: dark; background: #101a42; color: #f4f6fb; }
  @media (prefers-color-scheme: dark) {
    html[data-sk-theme='auto'] { color-scheme: dark; background: #101a42; color: #f4f6fb; }
  }
</style>
<p>${frame} (stand-in)</p>
<script>
  // The parent's origin: the browser names it; Firefox gives it in the referrer.
  var parentOrigin = (location.ancestorOrigins && location.ancestorOrigins[0]) ||
    (document.referrer ? new URL(document.referrer).origin : null);
  window.received = [];
  // The label says what the frame was asked for and what it shows now: its room and its theme.
  var base = document.querySelector('p').textContent;
  function describe() {
    var parts = [base];
    ['room', 'theme'].forEach(function (name) {
      var value = document.documentElement.getAttribute('data-sk-' + name);
      if (value !== null) parts.push(name + ' ' + value);
    });
    document.querySelector('p').textContent = parts.join(', ');
  }
  window.say = function (type, fields) {
    if (parentOrigin) parent.postMessage(Object.assign({ source: ${literal(source)}, type: type }, fields), parentOrigin);
  };
  addEventListener('message', function (event) {
    if (event.origin !== parentOrigin || event.source !== parent) return;
    if (!event.data || event.data.source !== ${literal(host)}) return;
    window.received.push(event.data);
    // A theme sent by the page, as the website's views take it (since v0.47.0).
    if (event.data.type === 'theme' && ['light', 'dark', 'auto'].indexOf(event.data.theme) >= 0) {
      document.documentElement.setAttribute('data-sk-theme', event.data.theme);
      describe();
    }
  });
  // What the game asked the frame for, shown where a test (and a person) reads it.
  var asked = new URLSearchParams(location.search);
  ['room', 'theme'].forEach(function (name) {
    var value = asked.get(name);
    if (value === null) return;
    document.documentElement.setAttribute('data-sk-' + name, value);
  });
  describe();
  var ready = ${literal(ready)};
  if (ready && parent !== window) window.say(ready.type, ready);
</script>`;
}
