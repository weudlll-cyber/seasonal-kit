export declare function captureFiles(run: string, capture: string | undefined, repo: string): string[];
export declare function requireCapture(run: string, capture: string | undefined, repo: string): void;
export declare function copyCapture(repo: string, clone: string, files: readonly string[]): string[];
export declare function overlayTesting(clone: string, repo: string): void;
