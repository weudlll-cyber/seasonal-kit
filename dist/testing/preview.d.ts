import type { StandInMember } from './standInContract.js';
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
export declare function previewSettings(argv: readonly string[], env: Readonly<Record<string, string | undefined>>, repo?: string): PreviewSettings;
export interface Preview {
    readonly address: string;
    readonly memberAddresses: readonly {
        readonly name: string;
        readonly address: string;
    }[];
    readonly origin: string;
    readonly stop: () => Promise<void>;
}
export declare function startPreview(settings: PreviewSettings, say?: (line: string) => void): Promise<Preview>;
export declare function runPreview(argv: readonly string[], env: Readonly<Record<string, string | undefined>>, say: (line: string) => void, onStop: (stop: () => Promise<void>) => void): Promise<number>;
