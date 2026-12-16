/**
 * @file   tests/shipped-script.test.ts
 * @brief  The built fit modules still join into one script, as a spec's own page reads them.
 *
 * Why:    showcase/shipped.ts drops the import lines and joins the modules into one script: a
 *         module missing from its list, or a top-level name two modules share, fails only in the
 *         browser specs (25 of them in v0.64.4's first run). It is told here, in a second.
 * Depends on: showcase/shipped.ts, dist/ (built), typescript (the parser).
 * Source:     written here for v0.64.4.
 */
import ts from 'typescript';
import { describe, expect, it } from 'vitest';
import { fitScript } from '../showcase/shipped.js';

const source = ts.createSourceFile('fit.mjs', fitScript(), ts.ScriptTarget.Latest, false);

// The names a module declares at its top level.
const declared = source.statements.flatMap((statement) => {
  if (ts.isFunctionDeclaration(statement)) return [statement.name?.getText(source) ?? ''];
  if (ts.isVariableStatement(statement))
    return statement.declarationList.declarations.map((entry) => entry.name.getText(source));
  return [];
});

describe('the fit as one script', () => {
  it('declares no top-level name twice', () => {
    const twice = declared.filter((name, index) => declared.indexOf(name) !== index);
    expect(declared.length).toBeGreaterThan(20);
    expect(twice).toEqual([]);
  });
});
