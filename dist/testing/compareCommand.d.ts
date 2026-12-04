import { type Places } from './compareFolder.js';
export declare const compareUsage = "usage: sk-compare --game <game> --run \"<capture command>\" [--build \"<build command>\"]\n                  [--base origin/master] [--repo .] [--capture <files>]\n       sk-compare --clean <game>\n  --game   the game's name (letters, digits and \"-\")\n  --run    the game's capture command: its browser test that calls captureScreens with the\n           folder in SK_COMPARE_OUT. It runs in the base clone (old kit), then in the working\n           tree (new kit), on the game's stand-in and test database, never its dev database.\n  --build  what builds the game (and installs its kit) before each capture; optional\n  --base   the git ref of the old state (default origin/master); the working tree is the adoption\n  --capture the capture test file(s) and config, comma separated, copied from the working tree into\n           the base clone, which needs no capture test of its own; the base then takes\n           captureScreens from the working tree's kit (default: the spec file --run names)\n  --repo   the game's repository (default: here)\n  --clean  delete that game's comparison folder, SeasonalCompare when it is then empty, and the\n           temporary clone; says what it deleted and ends non-zero naming what is left\nThe images exist until the adoption is merged; run --clean after the merge.";
export interface Deps {
    readonly places: Places;
    readonly exec: (command: string, cwd: string, env: Readonly<Record<string, string>>) => Promise<number>;
    readonly git: (args: readonly string[], cwd: string) => string;
    readonly say: (line: string) => void;
}
export declare function kitVersionOf(repo: string): string;
export declare function runCompare(argv: readonly string[], deps: Deps): Promise<number>;
export declare function stopStarted(): void;
export declare function realDeps(say: (line: string) => void): Deps;
