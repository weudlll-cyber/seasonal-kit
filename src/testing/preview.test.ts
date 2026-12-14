/**
 * @file   src/testing/preview.test.ts
 * @brief  The local website-mode preview: its options, the one address, the signed-in member at
 *         the game, the call's stand-in, and a clean stop (K124).
 *
 * Responsibility: wrong or missing options are refused with a sentence and nothing starts, the
 *                 secret never printed; the port is the game's own entry's, with no default
 *                 and no option (K178); the members are the two defaults, the ones named, or the
 *                 one `--role` and `--can-host` describe; a single member's address signs them in
 *                 and leads to the game's website sign-in, which receives the member's identity
 *                 and the secret and no e-mail address; with several the address is the switch
 *                 page and each member has an address of their own (the switch itself:
 *                 ./standInSwitch.test); the shared view says a live call; the command says what to
 *                 open, refuses a taken port and closes when stopped. The game is a tiny local
 *                 server.
 * Depends on:     vitest, node:http, node:fs
 * Source:         new in the kit.
 */
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import http, { type IncomingHttpHeaders } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { DEFAULT_MEMBERS, previewSettings, runPreview, startPreview } from './preview.js';

let app: http.Server;
let appAddress = '';
let seen: { url: string; headers: IncomingHttpHeaders }[] = [];

beforeAll(async () => {
  app = http.createServer((request, response) => {
    seen.push({ url: request.url ?? '', headers: request.headers });
    response.writeHead(200, { 'content-type': 'text/plain' }).end('the game');
  });
  await new Promise<void>((done) => app.listen(0, '127.0.0.1', done));
  appAddress = `http://127.0.0.1:${String((app.address() as AddressInfo).port)}`;
});

afterAll(() => {
  app.closeAllConnections();
  app.close();
});

// A port nothing listens on, for a test that needs a fixed one.
async function freePort(): Promise<number> {
  const probe = http.createServer();
  await new Promise<void>((done) => probe.listen(0, '127.0.0.1', done));
  const { port } = probe.address() as AddressInfo;
  await new Promise((done) => probe.close(done));
  return port;
}

const SECRET = 'preview-test-secret-of-thirty-two-letters';
const env = { GAME_SECRET: SECRET };
const args = (more: Record<string, string> = {}): string[] =>
  Object.entries({
    slug: 'mini-games',
    app: appAddress,
    'secret-header': 'X-Smg-Proxy-Secret',
    'secret-env': 'GAME_SECRET',
    ...more,
  }).flatMap(([name, value]) => [`--${name}`, value]);

// The game's own entry, as its package.json would hold it.
const entry = (port: number) => ({ game: 'mini-games', port, folder: 'preview-test' });
const useEntry = (port: number): void => {
  vi.stubEnv('SK_GAME_CONFIG', JSON.stringify(entry(port)));
};
beforeEach(() => {
  useEntry(4410);
});
afterAll(() => {
  vi.unstubAllEnvs();
});

describe('previewSettings', () => {
  it('reads the options, with the entry’s port and a host, a player and a tester by default', () => {
    expect(previewSettings(args(), env)).toMatchObject({
      slug: 'mini-games',
      app: appAddress,
      secret: SECRET,
      port: 4410,
      members: DEFAULT_MEMBERS,
    });
    expect(DEFAULT_MEMBERS.map((m) => m.canHost)).toEqual([true, false, false]);
    expect(DEFAULT_MEMBERS.map((m) => m.canTest === true)).toEqual([false, false, true]);
  });

  it('keeps the one member of --role and --can-host, as before v0.46.0', () => {
    const host = [...args({ role: 'organiser' }), '--can-host'];
    expect(previewSettings(host, env).members).toEqual([
      { name: 'Preview Member', role: 'organiser', canHost: true, canTest: false },
    ]);
    expect(previewSettings(args({ role: 'member' }), env).members).toEqual([
      { name: 'Preview Member', role: 'member', canHost: false, canTest: false },
    ]);
  });

  it('reads --member, as many as are named', () => {
    const named = [...args({ member: 'Ann:organiser:host' }), '--member', 'Bo Two:member'];
    expect(previewSettings(named, env).members).toEqual([
      { name: 'Ann', role: 'organiser', canHost: true, canTest: false },
      { name: 'Bo Two', role: 'member', canHost: false, canTest: false },
    ]);
  });

  it.each([
    [{ slug: '../x' }, /--slug/],
    [{ app: 'https://example.org' }, /--app is the game on this computer/],
    [{ 'secret-header': 'a b' }, /--secret-header/],
    [{ 'secret-env': 'NOT_SET' }, /--secret-env names a variable that is set: NOT_SET/],
    [{ port: '4400' }, /Unknown option '--port'/],
    [{ role: 'owner' }, /--role/],
    [{ member: 'Ann' }, /--member is <name>:<role>/],
    [{ member: 'Ann:owner' }, /--member is <name>:<role>/],
    [{ member: 'ann@example.org:member' }, /--member is <name>:<role>/],
    [{ member: 'Ann:member:guest' }, /third part is host/],
    [{ member: 'Ann:member:host:more' }, /--member is <name>:<role>/],
    [{ member: 'Ann:member', role: 'admin' }, /do not go with --member/],
  ])('refuses %o', (wrong, sentence) => {
    expect(() => previewSettings(args(wrong), env)).toThrow(sentence);
  });
});

describe('the preview’s port (K178)', () => {
  it('takes the port from the game’s package.json, and has no default without the entry', () => {
    vi.stubEnv('SK_GAME_CONFIG', '');
    const repo = mkdtempSync(join(tmpdir(), 'sk-preview-'));
    const write = (pkg: object): void => {
      writeFileSync(join(repo, 'package.json'), JSON.stringify(pkg));
    };
    write({ seasonalKit: entry(5392) });
    expect(previewSettings(args(), env, repo).port).toBe(5392);
    write({});
    expect(() => previewSettings(args(), env, repo)).toThrow('needs "seasonalKit"');
    rmSync(repo, { recursive: true });
  });
});

describe('startPreview', () => {
  it('signs one test member in at the game through its one address, and stops', async () => {
    const port = await freePort();
    useEntry(port);
    const preview = await startPreview(
      previewSettings(args({ role: 'member' }), env),
      () => undefined,
    );
    // The one address is the switch page, one member too (since v0.53.0); the member's own address signs in.
    expect(preview.address).toBe(`http://127.0.0.1:${String(port)}/preview/`);
    expect(preview.memberAddresses[0]?.address).toBe(
      `http://127.0.0.1:${String(port)}/login?next=%2Fgames%2Fmini-games%2Fauth%2Fwebsite&as=1001`,
    );
    const login = await fetch(
      `${preview.origin}/login?next=%2Fgames%2Fmini-games%2Fauth%2Fwebsite`,
      { redirect: 'manual' },
    );
    const cookie = (login.headers.get('set-cookie') ?? '').split(';')[0] ?? '';
    expect(login.headers.get('location')).toBe('/games/mini-games/auth/website');
    seen = [];
    await fetch(`${preview.origin}/games/mini-games/auth/website`, { headers: { cookie } });
    const got = seen.at(-1)?.headers ?? {};
    expect(got['x-acting-user']).toBe('Preview Member');
    expect(preview.memberAddresses).toHaveLength(1);
    expect(got['x-smg-proxy-secret']).toBe(SECRET);
    expect(JSON.stringify(got)).not.toContain('@');
    const call = await (await fetch(`${preview.origin}/embed/call/shared?theme=dark`)).text();
    expect(call).toContain('"call":7,"status":"live"');
    await preview.stop();
    await expect(fetch(preview.origin)).rejects.toThrow();
  });
});

describe('startPreview with several members', () => {
  it('opens the switch page and gives each member an address that signs only them in', async () => {
    const port = await freePort();
    useEntry(port);
    const preview = await startPreview(previewSettings(args(), env), () => undefined);
    expect(preview.address).toBe(`http://127.0.0.1:${String(port)}/preview/`);
    expect(preview.memberAddresses.map((m) => m.name)).toEqual([
      'Preview Host',
      'Preview Player',
      'Preview Tester',
    ]);
    for (const [index, member] of preview.memberAddresses.entries()) {
      const login = await fetch(member.address, { redirect: 'manual' });
      const cookie = (login.headers.get('set-cookie') ?? '').split(';')[0] ?? '';
      expect(cookie).toBe(`se.sid=${String(1001 + index)}`);
      seen = [];
      await fetch(`${preview.origin}/games/mini-games/auth/website`, { headers: { cookie } });
      const got = seen.at(-1)?.headers ?? {};
      expect(got['x-acting-user']).toBe(member.name);
      expect(got['x-acting-user-can-host']).toBe(String(index === 0));
      expect(got['x-acting-user-can-test']).toBe(String(index === 2));
    }
    await preview.stop();
  });
});

describe('what startPreview says (v0.49.1)', () => {
  it('names the address, each member with role and host flag, and the second window', async () => {
    const said: string[] = [];
    const port = await freePort();
    useEntry(port);
    const preview = await startPreview(previewSettings(args(), env), (line) => said.push(line));
    const base = `http://127.0.0.1:${String(port)}`;
    expect(said[0]).toBe(`Open: ${base}/preview/`);
    expect(said[1]).toMatch(/^ {2}Preview Host \(member, may host\): http:\/\/127\.0\.0\.1:/);
    expect(said[2]).toMatch(/^ {2}Preview Player \(member\): http:\/\/127\.0\.0\.1:/);
    expect(said[3]).toMatch(/^ {2}Preview Tester \(member, tester\): http:\/\/127\.0\.0\.1:/);
    expect(said[4]).toContain('second window');
    expect(said.join('\n')).not.toContain(SECRET);
    await preview.stop();
  });

  it('says one member without the second-window line, and to stdout by default', async () => {
    const written: string[] = [];
    const write = vi.spyOn(process.stdout, 'write').mockImplementation((chunk) => {
      written.push(String(chunk));
      return true;
    });
    const port = await freePort();
    useEntry(port);
    const preview = await startPreview(previewSettings(args({ role: 'admin' }), env));
    write.mockRestore();
    expect(written).toHaveLength(2);
    expect(written[1]).toMatch(/^ {2}Preview Member \(admin\): /);
    await preview.stop();
  });

  it('exports the default members', () => {
    expect(DEFAULT_MEMBERS.map((m) => m.name)).toEqual([
      'Preview Host',
      'Preview Player',
      'Preview Tester',
    ]);
  });
});

describe('runPreview', () => {
  const run = async (argv: string[]) => {
    const said: string[] = [];
    const stops: (() => Promise<void>)[] = [];
    const status = await runPreview(
      argv,
      env,
      (line) => said.push(line),
      (stop) => stops.push(stop),
    );
    return { status, said, stops };
  };

  it('says what to open, never the secret, and stops when told', async () => {
    const port = await freePort();
    useEntry(port);
    const first = await run(args());
    expect(first.status).toBe(0);
    expect(first.said[0]).toBe(`Open: http://127.0.0.1:${String(port)}/preview/`);
    expect(first.said.join('\n')).toContain('  Preview Player (member): http://127.0.0.1');
    expect(first.said.join('\n')).not.toContain(SECRET);
    // The port is taken: the second start says so and starts nothing.
    const second = await run(args());
    expect([second.status, second.stops]).toEqual([1, []]);
    expect(second.said[0]).toContain('EADDRINUSE');
    await first.stops[0]?.();
    expect(first.said.at(-1)).toBe('Preview stopped.');
  });

  it('gives its usage on --help, and after a wrong option', async () => {
    const help = await run(['--help']);
    expect([help.status, help.said[0]?.startsWith('usage: sk-preview')]).toEqual([0, true]);
    const wrong = await run(['--nonsense']);
    expect(wrong.status).toBe(1);
    expect(wrong.said.at(-1)).toContain('usage: sk-preview');
  });
});

describe('test rounds (v0.50.0, K139)', () => {
  it('reads a tester from --member and --can-test, and the testers-only switch', () => {
    const named = [...args({ member: 'Tess:member:tester' }), '--member', 'Hal:member:host+tester'];
    expect(previewSettings(named, env).members).toEqual([
      { name: 'Tess', role: 'member', canHost: false, canTest: true },
      { name: 'Hal', role: 'member', canHost: true, canTest: true },
    ]);
    const one = previewSettings([...args(), '--can-test', '--testers-only'], env);
    expect(one.members).toEqual([
      { name: 'Preview Member', role: 'member', canHost: false, canTest: true },
    ]);
    expect(one.testersOnly).toBe(true);
    expect(previewSettings(args(), env).testersOnly).toBe(false);
    expect(() => previewSettings(args({ member: 'Ann:member:boss' }), env)).toThrow(/third part/);
    expect(() => previewSettings([...args({ member: 'Ann:member' }), '--can-test'], env)).toThrow(
      /do not go with --member/,
    );
  });

  it('tells the game "Coming soon" at the sign-in, and only there, with --testers-only', async () => {
    for (const [flag, expected] of [
      [[], 'false'],
      [['--testers-only'], 'true'],
    ] as const) {
      const port = await freePort();
      useEntry(port);
      const preview = await startPreview(
        previewSettings([...args(), ...flag], env),
        () => undefined,
      );
      seen = [];
      // A browser's own header is never believed: only the stand-in speaks for the website.
      const own = { 'x-game-testers-only': 'true' };
      await fetch(`${preview.origin}/games/mini-games/auth/website`, {
        headers: own,
        redirect: 'manual',
      });
      expect(seen.at(-1)?.headers['x-game-testers-only']).toBe(expected);
      await fetch(`${preview.origin}/games/mini-games/anything`, { headers: own });
      expect(seen.at(-1)?.headers['x-game-testers-only']).toBeUndefined();
      await preview.stop();
    }
  });
});
