import fs from "node:fs";
import path from "node:path";
import ts from "typescript";
import { describe, expect, it } from "vitest";
import { en, type TranslationKey } from "../src/i18n/locales/en";
import { ru } from "../src/i18n/locales/ru";

const keys = Object.keys(en) as TranslationKey[];
const placeholders = (message: string) =>
  [...new Set([...message.matchAll(/\{(\w+)(?=[},])/g)].map((m) => m[1]))]
    .filter((name) => !/^\d+$/.test(name))
    .sort();

describe("Russian localization", () => {
  it("keeps every placeholder", () => {
    for (const key of keys)
      expect(placeholders(ru[key]), key).toEqual(placeholders(en[key]));
  });

  it("gives every plural all Russian forms", () => {
    for (const key of keys) {
      for (const [, forms] of ru[key].matchAll(/, plural,(.*?\})\s*\}/g)) {
        for (const form of ["one", "few", "many", "other"])
          expect(forms, key).toContain(`${form} {`);
      }
    }
  });
});

describe("localization coverage", () => {
  it("keeps user-facing JSX text and labels out of untranslated literals", () => {
    const missed: string[] = [];
    const allowed =
      /^(?:ExcaliDash|SQLite:?|S3:?|v|K|English|user@example\.com|cd backend && node scripts\/admin-recover\.cjs.*)$/;
    const labels =
      /^(title|placeholder|aria-label|ariaLabel|confirmText|cancelText|description|label|subtitle|alt)$/;
    const root = path.resolve(import.meta.dirname, "../src");
    for (const file of fs.readdirSync(root, { recursive: true }) as string[]) {
      if (!file.endsWith(".tsx")) continue;
      const source = ts.createSourceFile(
        file,
        fs.readFileSync(path.join(root, file), "utf8"),
        ts.ScriptTarget.Latest,
        true,
        ts.ScriptKind.TSX,
      );
      const visit = (node: ts.Node) => {
        let text: string | undefined;
        if (ts.isJsxText(node)) text = node.text.replace(/\s+/g, " ").trim();
        if (
          ts.isStringLiteral(node) &&
          ts.isJsxAttribute(node.parent) &&
          labels.test(node.parent.name.getText(source))
        )
          text = node.text;
        if (text && /[a-zA-Z]/.test(text) && !allowed.test(text)) {
          const { line } = source.getLineAndCharacterOfPosition(
            node.getStart(source),
          );
          missed.push(`${file}:${line + 1}: ${text}`);
        }
        ts.forEachChild(node, visit);
      };
      visit(source);
    }
    expect(missed).toEqual([]);
  });
});
