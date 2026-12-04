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
  {
    name: `command("Close") outside src/agua/ (dismiss via backdrop/Esc, or use Cancel, Done, or a specific action)`,
    regex: /\bcommand\(\s*["'`]close(?:\s+[^"'`]*)?["'`]/gi,
  },
];

const MONO_VALUE_REGEX =
  /\b(?:ui-monospace|monospace|SF Mono|Menlo|Consolas|Monaco|Courier(?: New)?)\b|var\(\s*--[a-z0-9-]*mono[a-z0-9-]*\s*\)/i;
const CSS_FONT_FAMILY_REGEX = /font-family\s*:\s*([^;{}]+)/gi;
const CSS_MONO_VAR_DEF_REGEX = /--[a-z0-9-]*mono[a-z0-9-]*\s*:/gi;
const TS_MONO_REGEX =
  /\bfont-mono\b|fontFamily\s*:\s*[^,}\n]*(?:monospace|ui-monospace|SF Mono|Menlo|Consolas|Monaco|Courier|--[a-z0-9-]*mono)/gi;

function isCodeElementSelector(selector: string): boolean {
  const trimmed = selector.trim();
  if (!trimmed) return false;
  // Take the subject compound selector (last segment after combinators)
  const subject = trimmed.split(/[\s>+~]+/).pop() ?? "";
  // Strip pseudo-classes/pseudo-elements before checking tag name
  const withoutPseudos = subject.replace(/:+[\w-]+(?:\([^)]*\))?/g, "");
  return /^(?:code|pre|samp)(?:$|[.#\[])/i.test(withoutPseudos);
}

export function findMonospaceViolations(relPath: string, content: string): string[] {
  const violations: string[] = [];

  if (relPath.endsWith(".css")) {
    const stripped = content.replace(/\/\*[\s\S]*?\*\//g, "");

    const varDefs = stripped.match(CSS_MONO_VAR_DEF_REGEX);
    if (varDefs) {
      violations.push(
        `${relPath}: monospace CSS custom property outside src/agua/ (use semantic <code>/<pre>/<samp> elements) (${varDefs.length}x)`,
      );
    }

    // Walk leaf rule blocks (no nested braces)
    const ruleRegex = /([^{}@;][^{}]*?)\{([^{}]*)\}/g;
    for (const match of stripped.matchAll(ruleRegex)) {
      const selectorList = match[1].trim();
      const body = match[2];
      let hasMonoFont = false;
      for (const decl of body.matchAll(CSS_FONT_FAMILY_REGEX)) {
        if (MONO_VALUE_REGEX.test(decl[1])) {
          hasMonoFont = true;
          break;
        }
      }
      if (!hasMonoFont) continue;

      const selectors = selectorList.split(",").map((s) => s.trim()).filter(Boolean);
      const nonCodeSelectors = selectors.filter((s) => !isCodeElementSelector(s));
      if (nonCodeSelectors.length > 0) {
        violations.push(
          `${relPath}: monospace font-family outside code elements (${nonCodeSelectors.join(", ")})`,
        );
      }
    }
  } else {
    const matches = content.match(TS_MONO_REGEX);
    if (matches) {
      violations.push(
        `${relPath}: monospace styling outside code elements (use <code>/<pre>/<samp> instead of font-mono/fontFamily) (${matches.length}x)`,
      );
    }
  }

  return violations;
}

describe("agua repo-wide hygiene ratchet", () => {
  test("product code outside src/agua/ has no cursor-pointer, raw form/button elements, or non-code monospace", async () => {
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

      violations.push(...findMonospaceViolations(relPath, content));
    }

    if (violations.length > 0) {
      throw new Error(`Agua hygiene violations:\n${violations.join("\n")}`);
    }
    expect(violations).toEqual([]);
  });

  test("monospace rule rejects non-code selectors and utilities but allows semantic code elements", () => {
    expect(
      findMonospaceViolations("styles.css", `.pill { font-family: ui-monospace, monospace; }`),
    ).toHaveLength(1);
    expect(
      findMonospaceViolations("styles.css", `:root { --font-mono: "SF Mono", monospace; }`),
    ).toHaveLength(1);
    expect(
      findMonospaceViolations("Card.tsx", `<span className="font-mono">12ms</span>`),
    ).toHaveLength(1);
    expect(
      findMonospaceViolations("Card.tsx", `<div style={{ fontFamily: "ui-monospace, monospace" }} />`),
    ).toHaveLength(1);

    expect(
      findMonospaceViolations(
        "styles.css",
        `.doc code, pre.snippet, samp { font-family: var(--agua-font-mono); }`,
      ),
    ).toEqual([]);
  });

  test("close-command rule rejects Close and Close ... but allows specific actions", () => {
    const closeRule = FORBIDDEN_PATTERNS.find((r) => r.name.includes(`command("Close")`));
    expect(closeRule).toBeDefined();
    expect(`command("Close")`.match(closeRule!.regex)).toHaveLength(1);
    expect(`command('close panel')`.match(closeRule!.regex)).toHaveLength(1);
    expect(`command("Done")`.match(closeRule!.regex)).toBeNull();
    expect(`command("Cancel")`.match(closeRule!.regex)).toBeNull();
  });
});
