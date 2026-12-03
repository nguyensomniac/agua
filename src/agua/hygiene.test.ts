import { describe, expect, test } from "bun:test";

const FORBIDDEN_PATTERNS: readonly { name: string; regex: RegExp }[] = [
  {
    name: "cursor-pointer (buttons & controls must use default cursor)",
    regex: /\bcursor-pointer\b|cursor:\s*pointer\b/g,
  },
  {
    name: "raw <button> outside src/agua/ (use Button or Pressable)",
    regex: /<button\b/g,
  },
  {
    name: "raw <input> outside src/agua/ (use TextField)",
    regex: /<input\b/g,
  },
  {
    name: "raw <textarea> outside src/agua/ (use Textarea)",
    regex: /<textarea\b/g,
  },
  {
    name: "raw <select> outside src/agua/ (use Select)",
    regex: /<select\b/g,
  },
  {
    name: "horizontal divider <hr> (separate with spacing or tonal surfaces, not lines)",
    regex: /<hr\b/g,
  },
];

describe("agua repo-wide hygiene ratchet", () => {
  test("product code outside src/agua/ has no cursor-pointer or raw form/button elements", async () => {
    const violations: string[] = [];
    const glob = new Bun.Glob("**/*.{ts,tsx,css}");
    const sourceRoot = `${import.meta.dir}/..`;

    for await (const relPath of glob.scan({ cwd: sourceRoot, onlyFiles: true })) {
      if (relPath.startsWith("agua/") || relPath.includes(".test.")) continue;
      const content = await Bun.file(`${sourceRoot}/${relPath}`).text();

      for (const rule of FORBIDDEN_PATTERNS) {
        const matches = content.match(rule.regex);
        if (matches) {
          violations.push(`${relPath}: ${rule.name} (${matches.length}x)`);
        }
      }
    }

    if (violations.length > 0) {
      throw new Error(`Agua hygiene violations:\n${violations.join("\n")}`);
    }
    expect(violations).toEqual([]);
  });
});
