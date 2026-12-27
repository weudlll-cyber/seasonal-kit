// How long the network must have been still, and how long the wait may last (ms). QUIET_MS is a test
// seam: compareIdle.test.ts measures the wait against it.
export const QUIET_MS = 500;
const IDLE_TIMEOUT_MS = 5000;
export function watchNetwork(page) {
    let inFlight = 0;
    let lastChange = Date.now();
    const start = (request) => {
        if (request.resourceType() === 'eventsource')
            return;
        inFlight += 1;
        lastChange = Date.now();
    };
    const end = (request) => {
        if (request.resourceType() === 'eventsource')
            return;
        inFlight = Math.max(0, inFlight - 1);
        lastChange = Date.now();
    };
    page.on('request', start);
    page.on('requestfinished', end);
    page.on('requestfailed', end);
    return {
        quiet: async (timeoutMs = IDLE_TIMEOUT_MS) => {
            const until = Date.now() + timeoutMs;
            while (Date.now() < until && (inFlight > 0 || Date.now() - lastChange < QUIET_MS)) {
                await new Promise((done) => setTimeout(done, 50));
            }
        },
        stop: () => {
            page.off('request', start);
            page.off('requestfinished', end);
            page.off('requestfailed', end);
        },
    };
}
