import { type FigureExpression, type FigureSpec } from './figureCatalogue.js';
export type FigureView = 'full' | 'bust';
export type FigurePose = 'default' | 'cheer';
export interface FigureSvgOptions {
    readonly view: FigureView;
    readonly expression?: FigureExpression;
    readonly pose?: FigurePose;
}
export declare function figureAspect(view: FigureView): string;
export declare function figureSvg(input: FigureSpec, options: FigureSvgOptions): string;
