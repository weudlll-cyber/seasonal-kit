/**
 * @file   src/testing/preview.ts
 * @brief  The local website-mode preview: the stand-in website in front of a game's running dev
 *         server, with test members signed in, for the owner to look at before a merge (K124).
 *
 * Responsibility: `previewSettings(argv, env)` reads the command's options (`previewUsage`);
 *                 `startPreview(settings)` (exported from the testing entry since v0.46.0, so a game
 *                 can start it from its own script) starts ./websiteStandIn on 127.0.0.1 with the
 *                 game's app behind it, the test members and a live shared call to show the slot,
 *                 and answers the address to open. A list of members, default a host and a player
 *                 (since v0.46.0): with more than one the address is a page with a switch between
 *                 them above the game (./standInSwitch), and each member also has an address of
 *                 their own that signs in only them, for a second window; with one it is the
 *                 game's website sign-in, as before. Since v0.49.1 `startPreview` says, as it starts
 *                 (to stdout, or to the `say` it is given), the address to open and one line per
 *                 member (name, role, whether they may host, the address that signs only them in)
 *                 and that a second member needs a second window or a private one
 *                 (`previewLines`); `DEFAULT_MEMBERS` is exported from the testing entry. Since
 *                 v0.50.0 (K139) a member may be a tester (the default list has "Preview Tester";
 *                 `--member ...:tester`, `--can-test`) and `--testers-only` says the game's card
 *                 is "Coming soon". Since v0.53.0 the preview always opens at `/preview/` (the page with
 *                 the member switch, one member too) and that page has a button that turns "Coming
 *                 soon" on and off while it runs (./standInSwitch). `runPreview` is the command (./previewCli): it
 *                 says what to open and stops when told. The app must be on this computer. The
 *                 proxy secret is read from the environment and never printed. The preview writes
 *                 nothing: what changes in the game's database is what the game does for a
 *                 signed-in member. The call is the stand-in's page, not a real call.
 * Depends on:     node:util, ./websiteStandIn
 * Source:         new in the kit, on the stand-in (K74).
 */
import { parseArgs } from 'node:util';
import { startWebsiteStandIn } from './websiteStandIn.js';
const previewUsage = `usage: sk-preview --slug <game> --app <http://127.0.0.1:port> --secret-header <name>
                  --secret-env <VARIABLE> --port <port> [--member <name>:<role>[:host]]...
                  [--role member|organiser|admin] [--can-host] [--can-test] [--testers-only]
  --slug           the game's name under /games/<slug>/
  --app            where the game, running in website mode, answers on this computer
  --secret-header  the header the game trusts the website's proxy by
  --secret-env     the environment variable holding that header's value, as the game reads it
  --port           where the preview listens (no default): a port of its own, not the one the
                   game's server answers on
  --member         a test member (repeat it): a name of letters, digits, spaces, - and _, the role
                   (member, organiser or admin) and, after a second colon, the word host where the
                   member may host, tester where they are a tester, or host+tester. Default:
                   three, "Preview Host" (may host), "Preview Player" and "Preview Tester" (tester).
                   The page /preview/ shows a switch between them.
  --role           one plain member, as before v0.46.0: that role (default member); --can-host
                   lets that member host and --can-test makes them a tester. Not together with
                   --member.
  --testers-only   the game's card is "Coming soon": the stand-in says so at the sign-in
                   (x-game-testers-only) and in its season feed, so the game admits only testers,
                   hosts and admins. While it runs, the button on /preview/ turns it on and off
                   (this computer only); the frame signs in anew and the game hears the new state.
Stop it with Ctrl+C.`;
// The three members of a preview that names none: one who may host, one who may not and, since
// v0.50.0, a tester, so a game that needs a host and a player, or two players, shows both sides and
// one that has test rounds shows who sees them.
export const DEFAULT_MEMBERS = [
    { name: 'Preview Host', role: 'member', canHost: true },
    { name: 'Preview Player', role: 'member', canHost: false },
    { name: 'Preview Tester', role: 'member', canHost: false, canTest: true },
];
const OPTIONS = {
    slug: { type: 'string' },
    app: { type: 'string' },
    'secret-header': { type: 'string' },
    'secret-env': { type: 'string' },
    port: { type: 'string' },
    member: { type: 'string', multiple: true },
    role: { type: 'string' },
    'can-host': { type: 'boolean' },
    'can-test': { type: 'boolean' },
    'testers-only': { type: 'boolean' },
};
const LOCAL_APP = /^http:\/\/(?:127\.0\.0\.1|localhost|\[::1\]):\d{1,5}\/?$/;
const ROLES = ['member', 'organiser', 'admin'];
function need(ok, sentence) {
    if (!ok)
        throw new Error(sentence);
}
// `<name>:<role>[:host|tester|host+tester]`.
function parseMember(text) {
    const [name = '', role = '', flag, ...more] = text.split(':');
    const known = ROLES.find((r) => r === role);
    need(/^[A-Za-z0-9 _-]{1,40}$/.test(name) && known !== undefined && more.length === 0, `--member is <name>:<role>[:host], like "Player Two:member", not "${text}".`);
    const flags = (flag ?? '').split('+');
    need(flag === undefined || flags.every((f) => f === 'host' || f === 'tester'), `--member's third part is host, tester or host+tester, not "${flag ?? ''}".`);
    return {
        name,
        role: known ?? 'member',
        canHost: flags.includes('host'),
        canTest: flags.includes('tester'),
    };
}
// The members: those named, or the one --role and --can-host describe (as before v0.46.0), or the
// three defaults (a host, a player and a tester).
function membersOf(values) {
    const named = values.member ?? [];
    const single = values.role !== undefined || values['can-host'] === true || values['can-test'] === true;
    need(!(single && named.length > 0), '--role, --can-host and --can-test do not go with --member.');
    if (named.length > 0)
        return named.map(parseMember);
    if (!single)
        return DEFAULT_MEMBERS;
    const role = ROLES.find((r) => r === (values.role ?? 'member'));
    need(role !== undefined, '--role is member, organiser or admin.');
    return [
        {
            name: 'Preview Member',
            role: role ?? 'member',
            canHost: values['can-host'] === true,
            canTest: values['can-test'] === true,
        },
    ];
}
export function previewSettings(argv, env) {
    const { values } = parseArgs({ args: [...argv], options: OPTIONS });
    const { slug = '', app = '', 'secret-header': secretHeader = '' } = values;
    const variable = values['secret-env'] ?? '';
    const secret = env[variable] ?? '';
    const port = Number(values.port);
    need(/^[a-z0-9-]+$/.test(slug), '--slug is the game’s name, as in /games/<slug>/.');
    need(LOCAL_APP.test(app), '--app is the game on this computer, like http://127.0.0.1:5400.');
    need(/^[A-Za-z0-9-]+$/.test(secretHeader), '--secret-header is the proxy’s header name.');
    need(variable !== '' && secret !== '', `--secret-env names a variable that is set: ${variable}`);
    need(values.port !== undefined, '--port is needed: the port the preview listens on.');
    need(Number.isInteger(port) && port > 0 && port < 65536, '--port is a port number.');
    return {
        slug,
        app: app.replace(/\/$/, ''),
        secretHeader,
        secret,
        port,
        members: membersOf(values),
        testersOnly: values['testers-only'] === true,
    };
}
// A test member for the stand-in: no e-mail address, and three steps so the header shows its
// badges. Ids count up from 1001.
function testMember(member, index) {
    const icon = (n) => `/media/step-icons/${String(n).padStart(32, '0')}.webp`;
    return {
        id: 1001 + index,
        name: member.name,
        role: member.role,
        canHost: member.canHost,
        canTest: member.canTest === true,
        steps: [
            { ladder: 'holder', name: 'Diamond holder', icon: icon(1) },
            { ladder: 'farmer', name: 'Golden farmer', icon: icon(2) },
            { ladder: 'investor', name: 'Early investor', icon: icon(3) },
        ],
    };
}
// The call the stand-in's shared view says is live, so the dock's slot shows.
const SHARED_CALL = 7;
// What the preview says when it starts (since v0.49.1): the one address to open, then one line per
// member, "name (role, may host): the address that signs only them in", and, with several, that a
// second member needs a second window or a private one (the browser holds one sign-in).
function previewLines(preview, members) {
    const lines = [`Open: ${preview.address}`];
    for (const [index, { name, address }] of preview.memberAddresses.entries()) {
        const flags = (members[index]?.canHost === true ? ', may host' : '') +
            (members[index]?.canTest === true ? ', tester' : '');
        lines.push(`  ${name} (${members[index]?.role ?? 'member'}${flags}): ${address}`);
    }
    if (members.length > 1) {
        lines.push('A second member needs a second window, a private one or another browser profile.');
    }
    return lines;
}
// Prints to the terminal the game's own script runs in; a test or the command gives its own.
const toStdout = (line) => {
    process.stdout.write(`${line}
`);
};
export async function startPreview(settings, say = toStdout) {
    const { slug, app, secretHeader, secret, port } = settings;
    const members = settings.members.map(testMember);
    const site = await startWebsiteStandIn({
        games: { [slug]: { app, secretHeader, secret } },
        members,
        port,
        sharedCall: SHARED_CALL,
        ...(settings.testersOnly === true ? { testersOnly: [slug] } : {}),
        // Always framed since v0.53.0: the page has the "Coming soon" switch, with one member too.
        framed: slug,
    });
    site.signInAs(members[0]?.id ?? null);
    const signIn = encodeURIComponent(`/games/${slug}/auth/website`);
    const login = `${site.origin}/login?next=${signIn}`;
    const preview = {
        address: `${site.origin}/preview/`,
        memberAddresses: members.map((m) => ({ name: m.name, address: `${login}&as=${String(m.id)}` })),
        origin: site.origin,
        stop: site.close,
    };
    for (const line of previewLines(preview, settings.members))
        say(line);
    return preview;
}
// The command: 0 once it listens (it then runs until stopped), 1 where it cannot start.
export async function runPreview(argv, env, say, onStop) {
    if (argv.includes('--help')) {
        say(previewUsage);
        return 0;
    }
    try {
        const settings = previewSettings(argv, env);
        // startPreview says the addresses and the members as it starts.
        const preview = await startPreview(settings, say);
        say(`It signs a test member in and opens ${settings.slug} in website mode. The game must run ` +
            `in website mode at ${settings.app}, with ${preview.origin}/games/${settings.slug}/ as its ` +
            'public address and the same secret. The shared call is a stand-in: the real one is only ' +
            'on the website. Stop with Ctrl+C.');
        onStop(async () => {
            await preview.stop();
            say('Preview stopped.');
        });
        return 0;
    }
    catch (error) {
        say(`preview: ${error instanceof Error ? error.message : String(error)}`);
        say(previewUsage);
        return 1;
    }
}
