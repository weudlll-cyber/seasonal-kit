export declare function installCommand(dir: string): string | undefined;
export declare const adoptionRun: (run: string, repo: string) => string;
export declare function baseRun(run: string, repo: string, clone: string): {
    command: string;
    fromAdoption: boolean;
};
export declare function baseEnv(clone: string): Record<string, string>;
