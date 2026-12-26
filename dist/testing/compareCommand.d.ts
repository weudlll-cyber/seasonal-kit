import { type Places } from './compareFolder.js';
export declare const compareUsage = "usage: sk-compare --game <game> --run \"<capture command>\" [--build \"<build command>\"]\n                  [--base origin/master] [--repo .] [--capture <files>] [--install \"<command>\"]\n                  [--root <folder>]\n       sk-compare --clean <game> [--root <folder>]\n  --game   the game's name (letters, digits and \"-\")\n  --run    the game's capture command: its browser test that calls captureScreens with the\n           folder in SK_COMPARE_OUT. It runs in the base clone (old kit), then in the working\n           tree (new kit), on the game's stand-in and test database, never its dev database.\n           A package script the base does not have yet (\"pnpm compare\") runs there as the\n           working tree's script body.\n  --install the base clone's install, before --build (default: its lockfile's package manager,\n           frozen lockfile, --ignore-scripts; no lockfile, no install)\n  --build  what builds the game before each capture; optional\n  --base   the git ref of the old state (default origin/master); the working tree is the adoption\n  --capture the capture test file(s) and config, comma separated, copied from the working tree into\n           the base clone, which needs no capture test of its own; the base then takes\n           captureScreens from the working tree's kit (default: the spec file --run names and the\n           Playwright config it uses). A --run that names no spec file needs --capture: without\n           either the run is refused before anything is cloned\n  --root   the folder that holds the comparisons (else the variable SK_COMPARE_ROOT, else\n           \"<the game's folder>-compare\" from \"seasonalKit\" in the game's package.json)\n  --repo   the game's repository (default: here)\n  --clean  delete that game's whole comparison folder (also what is not the tool's own, since the\n           command is explicit), the root when it is then empty, and the temporary clone; says what\n           it deleted and ends non-zero naming what is left. A new run deletes only what the tool\n           made: version folders with a .sk-compare marker\nThe images exist until the adoption is merged; run --clean after the merge.";
export interface Deps {
    readonly places: Places;
    readonly exec: (command: string, cwd: string, env: Readonly<Record<string, string>>) => Promise<number>;
    readonly git: (args: readonly string[], cwd: string) => string;
    readonly say: (line: string) => void;
}
export declare const OPTIONS: {
    readonly game: {
        readonly type: "string";
    };
    readonly run: {
        readonly type: "string";
    };
    readonly build: {
        readonly type: "string";
    };
    readonly base: {
        readonly type: "string";
        readonly default: "origin/master";
    };
    readonly repo: {
        readonly type: "string";
        readonly default: ".";
    };
    readonly capture: {
        readonly type: "string";
    };
    readonly install: {
        readonly type: "string";
    };
    readonly clean: {
        readonly type: "string";
    };
    readonly root: {
        readonly type: "string";
    };
    readonly help: {
        readonly type: "boolean";
    };
};
export declare function kitVersionOf(repo: string): string;
export declare function runCompare(argv: readonly string[], deps: Deps): Promise<number>;
