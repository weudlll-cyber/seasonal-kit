export interface GameConfig {
    readonly game: string;
    readonly port: number;
    readonly folder: string;
}
export declare const CONFIG_ENV = "SK_GAME_CONFIG";
export declare const GAME_NAME: RegExp;
export declare function gameConfig(repo?: string): GameConfig;
export declare function baseUrlOf(config: GameConfig, asked: string | undefined): string;
