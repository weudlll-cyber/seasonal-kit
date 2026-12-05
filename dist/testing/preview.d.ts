import type { StandInMember } from './standInContract.js';
export declare const previewUsage = "usage: sk-preview --slug <game> --app <http://127.0.0.1:port> --secret-header <name>\n                  --secret-env <VARIABLE> [--port 4400] [--member <name>:<role>[:host]]...\n                  [--role member|organiser|admin] [--can-host] [--can-test] [--testers-only]\n  --slug           the game's name under /games/<slug>/\n  --app            where the game, running in website mode, answers on this computer\n  --secret-header  the header the game trusts the website's proxy by\n  --secret-env     the environment variable holding that header's value, as the game reads it\n  --port           where the preview listens (default 4400)\n  --member         a test member (repeat it): a name of letters, digits, spaces, - and _, the role\n                   (member, organiser or admin) and, after a second colon, the word host where the\n                   member may host, tester where they are a tester, or host+tester. Default:\n                   three, \"Preview Host\" (may host), \"Preview Player\" and \"Preview Tester\" (tester).\n                   The page /preview/ shows a switch between them.\n  --role           one plain member, as before v0.46.0: that role (default member); --can-host\n                   lets that member host and --can-test makes them a tester. Not together with\n                   --member.\n  --testers-only   the game's card is \"Coming soon\": the stand-in says so at the sign-in\n                   (x-game-testers-only) and in its season feed, so the game admits only testers,\n                   hosts and admins. While it runs, the button on /preview/ turns it on and off\n                   (this computer only); the frame signs in anew and the game hears the new state.\nStop it with Ctrl+C.";
export interface PreviewMember {
    readonly name: string;
    readonly role: StandInMember['role'];
    readonly canHost: boolean;
    readonly canTest?: boolean;
}
export interface PreviewSettings {
    readonly slug: string;
    readonly app: string;
    readonly secretHeader: string;
    readonly secret: string;
    readonly port: number;
    readonly members: readonly PreviewMember[];
    readonly testersOnly?: boolean;
}
export declare const DEFAULT_MEMBERS: readonly PreviewMember[];
export declare function previewSettings(argv: readonly string[], env: Readonly<Record<string, string | undefined>>): PreviewSettings;
export interface Preview {
    readonly address: string;
    readonly memberAddresses: readonly {
        readonly name: string;
        readonly address: string;
    }[];
    readonly origin: string;
    readonly stop: () => Promise<void>;
}
export declare function previewLines(preview: Pick<Preview, 'address' | 'memberAddresses'>, members: readonly PreviewMember[]): string[];
export declare function startPreview(settings: PreviewSettings, say?: (line: string) => void): Promise<Preview>;
export declare function runPreview(argv: readonly string[], env: Readonly<Record<string, string | undefined>>, say: (line: string) => void, onStop: (stop: () => Promise<void>) => void): Promise<number>;
