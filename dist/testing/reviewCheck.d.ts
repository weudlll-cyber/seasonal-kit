import { type Review } from './reviewFile.js';
export declare function readReview(dir: string): Review;
export declare function setVerdict(dir: string, id: string, word: string, why: string): void;
export declare function carryVerdicts(from: string, dir: string): number;
export declare function checkReview(dir: string): string[];
