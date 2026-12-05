export declare function installCommand(dir: string): string | undefined;
export declare function baseRun(run: string, repo: string, clone: string): {
    command: string;
    fromAdoption: boolean;
};
export declare function baseEnv(clone: string): Record<string, string>;
