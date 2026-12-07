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

const CSS_RULE_REGEX = /([^{}@;][^{}]*?)\{([^{}]*)\}/g;

function stripCssImportant(value: string): string {
  return value.replace(/\s*!important\s*$/i, "").trim();
}

function stripParens(value: string): string {
  let prev = value;
  let next = prev.replace(/\([^()]*\)/g, "");
  while (next !== prev) {
    prev = next;
    next = prev.replace(/\([^()]*\)/g, "");
  }
  return next;
}

function isNonZeroCssLength(token: string): boolean {
  const v = token.trim().toLowerCase();
  if (!v || v === "none" || v === "unset" || v === "initial" || v === "revert") return false;
  if (/^0(?:\.0+)?(?:[a-z%]+)?$/.test(v)) return false;
  return true;
}

function isVisibleBorderValue(rawValue: string): boolean {
  const v = stripCssImportant(rawValue).toLowerCase();
  if (!v || /^(?:0(?:\.0+)?(?:[a-z%]+)?|none|hidden|unset|initial|revert)$/.test(v)) {
    return false;
  }
  const topLevel = stripParens(v);
  if (/\b(?:none|hidden|transparent)\b/.test(topLevel)) {
    return false;
  }
  if (/(?:^|\s)0(?:\.0+)?(?:[a-z%]+)?(?=\s|$)/.test(topLevel)) {
    return false;
  }
  return true;
}

function hasNonZeroRadiusValue(rawValue: string): boolean {
  const v = stripCssImportant(rawValue).toLowerCase();
  if (!v || /^(?:none|unset|initial|revert)$/.test(v)) return false;
  const topLevel = stripParens(v);
  const tokens = topLevel.split(/[\s/]+/).filter(Boolean);
  return tokens.some((t) => !/^0(?:\.0+)?(?:[a-z%]+)?$/.test(t));
}

interface BorderRadiusState {
  top: boolean;
  right: boolean;
  bottom: boolean;
  left: boolean;
  hasRadius: boolean;
}

function applyBorderRadiusDecl(state: BorderRadiusState, prop: string, rawVal: string): void {
  const val = stripCssImportant(rawVal);
  const lowerVal = val.toLowerCase();

  switch (prop) {
    case "border": {
      const visible = isVisibleBorderValue(val);
      state.top = state.right = state.bottom = state.left = visible;
      break;
    }
    case "border-left":
    case "border-inline-start":
      state.left = isVisibleBorderValue(val);
      break;
    case "border-right":
    case "border-inline-end":
      state.right = isVisibleBorderValue(val);
      break;
    case "border-top":
    case "border-block-start":
      state.top = isVisibleBorderValue(val);
      break;
    case "border-bottom":
    case "border-block-end":
      state.bottom = isVisibleBorderValue(val);
      break;
    case "border-inline": {
      const visible = isVisibleBorderValue(val);
      state.left = state.right = visible;
      break;
    }
    case "border-block": {
      const visible = isVisibleBorderValue(val);
      state.top = state.bottom = visible;
      break;
    }
    case "border-width": {
      const [p0, p1, p2, p3] = stripParens(val).split(/\s+/).filter(Boolean);
      if (p0 !== undefined && p1 === undefined) {
        const v = isNonZeroCssLength(p0);
        state.top = state.right = state.bottom = state.left = v;
      } else if (p0 !== undefined && p1 !== undefined && p2 === undefined) {
        state.top = state.bottom = isNonZeroCssLength(p0);
        state.right = state.left = isNonZeroCssLength(p1);
      } else if (p0 !== undefined && p1 !== undefined && p2 !== undefined && p3 === undefined) {
        state.top = isNonZeroCssLength(p0);
        state.right = state.left = isNonZeroCssLength(p1);
        state.bottom = isNonZeroCssLength(p2);
      } else if (p0 !== undefined && p1 !== undefined && p2 !== undefined && p3 !== undefined) {
        state.top = isNonZeroCssLength(p0);
        state.right = isNonZeroCssLength(p1);
        state.bottom = isNonZeroCssLength(p2);
        state.left = isNonZeroCssLength(p3);
      }
      break;
    }
    case "border-style": {
      const [p0, p1, p2, p3] = lowerVal.split(/\s+/).filter(Boolean);
      const hidden = (s: string) => s === "none" || s === "hidden";
      if (p0 !== undefined && p1 === undefined) {
        if (hidden(p0)) state.top = state.right = state.bottom = state.left = false;
      } else if (p0 !== undefined && p1 !== undefined && p2 === undefined) {
        if (hidden(p0)) state.top = state.bottom = false;
        if (hidden(p1)) state.right = state.left = false;
      } else if (p0 !== undefined && p1 !== undefined && p2 !== undefined && p3 === undefined) {
        if (hidden(p0)) state.top = false;
        if (hidden(p1)) state.right = state.left = false;
        if (hidden(p2)) state.bottom = false;
      } else if (p0 !== undefined && p1 !== undefined && p2 !== undefined && p3 !== undefined) {
        if (hidden(p0)) state.top = false;
        if (hidden(p1)) state.right = false;
        if (hidden(p2)) state.bottom = false;
        if (hidden(p3)) state.left = false;
      }
      break;
    }
    case "border-left-width":
    case "border-inline-start-width":
      state.left = isNonZeroCssLength(val);
      break;
    case "border-right-width":
    case "border-inline-end-width":
      state.right = isNonZeroCssLength(val);
      break;
    case "border-top-width":
    case "border-block-start-width":
      state.top = isNonZeroCssLength(val);
      break;
    case "border-bottom-width":
    case "border-block-end-width":
      state.bottom = isNonZeroCssLength(val);
      break;
    case "border-left-style":
    case "border-inline-start-style":
      if (lowerVal === "none" || lowerVal === "hidden") state.left = false;
      break;
    case "border-right-style":
    case "border-inline-end-style":
      if (lowerVal === "none" || lowerVal === "hidden") state.right = false;
      break;
    case "border-top-style":
    case "border-block-start-style":
      if (lowerVal === "none" || lowerVal === "hidden") state.top = false;
      break;
    case "border-bottom-style":
    case "border-block-end-style":
      if (lowerVal === "none" || lowerVal === "hidden") state.bottom = false;
      break;
    case "border-left-color":
    case "border-inline-start-color":
      if (lowerVal === "transparent") state.left = false;
      break;
    case "border-right-color":
    case "border-inline-end-color":
      if (lowerVal === "transparent") state.right = false;
      break;
    case "border-top-color":
    case "border-block-start-color":
      if (lowerVal === "transparent") state.top = false;
      break;
    case "border-bottom-color":
    case "border-block-end-color":
      if (lowerVal === "transparent") state.bottom = false;
      break;
    case "border-radius":
      state.hasRadius = hasNonZeroRadiusValue(val);
      break;
    case "border-top-left-radius":
    case "border-bottom-left-radius":
    case "border-start-start-radius":
    case "border-end-start-radius":
    case "border-top-right-radius":
    case "border-bottom-right-radius":
    case "border-start-end-radius":
    case "border-end-end-radius":
      if (hasNonZeroRadiusValue(val)) state.hasRadius = true;
      break;
  }
}

function splitTopLevel(input: string, delimiter: string): string[] {
  const parts: string[] = [];
  let current = "";
  let depth = 0;
  let quote: string | null = null;

  for (let i = 0; i < input.length; i++) {
    const ch = input[i];
    if (quote) {
      current += ch;
      if (ch === "\\" && i + 1 < input.length) {
        current += input[++i];
      } else if (ch === quote) {
        quote = null;
      }
      continue;
    }
    if (ch === "'" || ch === '"' || ch === "`") {
      quote = ch;
      current += ch;
      continue;
    }
    if (ch === "(" || ch === "[" || ch === "{") {
      depth++;
      current += ch;
      continue;
    }
    if (ch === ")" || ch === "]" || ch === "}") {
      depth = Math.max(0, depth - 1);
      current += ch;
      continue;
    }
    if (depth === 0 && ch === delimiter) {
      parts.push(current);
      current = "";
      continue;
    }
    current += ch;
  }
  if (current.trim()) parts.push(current);
  return parts;
}

function normalizeJsStyleValue(raw: string): string {
  const trimmed = raw.trim();
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'")) ||
    (trimmed.startsWith("`") && trimmed.endsWith("`"))
  ) {
    return trimmed.slice(1, -1).trim();
  }
  return trimmed;
}

function hasTailwindRoundedLeftBorderOnly(classList: string): boolean {
  const state: BorderRadiusState = {
    top: false,
    right: false,
    bottom: false,
    left: false,
    hasRadius: false,
  };

  for (const token of classList.split(/\s+/).filter(Boolean)) {
    if (token.includes(":")) continue;

    if (token === "rounded-none" || token === "rounded-0") {
      state.hasRadius = false;
    } else if (token === "rounded" || token.startsWith("rounded-")) {
      state.hasRadius = true;
    } else if (token === "border-0" || token === "border-none") {
      state.top = state.right = state.bottom = state.left = false;
    } else if (/^border(?:-(?:[1-9]\d*|\[[^\]]+\]))?$/.test(token)) {
      state.top = state.right = state.bottom = state.left = true;
    } else if (/^border-(?:l|s)-(?:0|none|transparent)$/.test(token)) {
      state.left = false;
    } else if (/^border-(?:l|s)(?:-(?:[1-9]\d*|\[[^\]]+\]))?$/.test(token)) {
      state.left = true;
    } else if (/^border-(?:r|e)-(?:0|none|transparent)$/.test(token)) {
      state.right = false;
    } else if (/^border-(?:r|e)(?:-(?:[1-9]\d*|\[[^\]]+\]))?$/.test(token)) {
      state.right = true;
    } else if (/^border-t-(?:0|none|transparent)$/.test(token)) {
      state.top = false;
    } else if (/^border-t(?:-(?:[1-9]\d*|\[[^\]]+\]))?$/.test(token)) {
      state.top = true;
    } else if (/^border-b-(?:0|none|transparent)$/.test(token)) {
      state.bottom = false;
    } else if (/^border-b(?:-(?:[1-9]\d*|\[[^\]]+\]))?$/.test(token)) {
      state.bottom = true;
    } else if (/^border-x-(?:0|none|transparent)$/.test(token)) {
      state.left = state.right = false;
    } else if (/^border-x(?:-(?:[1-9]\d*|\[[^\]]+\]))?$/.test(token)) {
      state.left = state.right = true;
    } else if (/^border-y-(?:0|none|transparent)$/.test(token)) {
      state.top = state.bottom = false;
    } else if (/^border-y(?:-(?:[1-9]\d*|\[[^\]]+\]))?$/.test(token)) {
      state.top = state.bottom = true;
    }
  }

  return state.hasRadius && state.left && !state.top && !state.right && !state.bottom;
}

export function findRoundedLeftBorderViolations(relPath: string, content: string): string[] {
  const violations: string[] = [];

  if (relPath.endsWith(".css")) {
    const stripped = content.replace(/\/\*[\s\S]*?\*\//g, "");

    for (const match of stripped.matchAll(CSS_RULE_REGEX)) {
      const selectorList = (match[1] ?? "").trim();
      const body = match[2] ?? "";
      const state: BorderRadiusState = {
        top: false,
        right: false,
        bottom: false,
        left: false,
        hasRadius: false,
      };

      for (const decl of body.split(";")) {
        const colon = decl.indexOf(":");
        if (colon === -1) continue;
        const prop = decl.slice(0, colon).trim().toLowerCase();
        const rawVal = decl.slice(colon + 1).trim();
        if (!prop || !rawVal) continue;
        applyBorderRadiusDecl(state, prop, rawVal);
      }

      if (state.hasRadius && state.left && !state.top && !state.right && !state.bottom) {
        violations.push(
          `${relPath}: border-left with border-radius while top/right/bottom borders are unset (${selectorList})`,
        );
      }
    }
  } else {
    const inlineStyleRegex = /style\s*=\s*\{\{([^{}]*)\}\}/g;
    for (const match of content.matchAll(inlineStyleRegex)) {
      const state: BorderRadiusState = {
        top: false,
        right: false,
        bottom: false,
        left: false,
        hasRadius: false,
      };
      for (const entry of splitTopLevel(match[1] ?? "", ",")) {
        const colon = entry.indexOf(":");
        if (colon === -1) continue;
        const rawKey = entry.slice(0, colon).trim().replace(/^['"]|['"]$/g, "");
        const rawVal = normalizeJsStyleValue(entry.slice(colon + 1));
        if (!rawKey || !rawVal) continue;
        const cssProp = rawKey.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`);
        applyBorderRadiusDecl(state, cssProp, rawVal);
      }
      if (state.hasRadius && state.left && !state.top && !state.right && !state.bottom) {
        violations.push(
          `${relPath}: inline borderLeft with borderRadius while top/right/bottom borders are unset`,
        );
      }
    }

    const classNameRegex = /className\s*=\s*(?:"([^"]*)"|'([^']*)'|\{\s*`([^`]*)`\s*\})/g;
    for (const match of content.matchAll(classNameRegex)) {
      const classList = match[1] ?? match[2] ?? match[3] ?? "";
      if (hasTailwindRoundedLeftBorderOnly(classList)) {
        violations.push(
          `${relPath}: left-only border utility with border-radius while other borders are unset`,
        );
      }
    }
  }

  return violations;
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
    for (const match of stripped.matchAll(CSS_RULE_REGEX)) {
      const selectorList = (match[1] ?? "").trim();
      const body = match[2] ?? "";
      let hasMonoFont = false;
      for (const decl of body.matchAll(CSS_FONT_FAMILY_REGEX)) {
        if (MONO_VALUE_REGEX.test(decl[1] ?? "")) {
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
  test("product code outside src/agua/ has no cursor-pointer, raw form/button elements, non-code monospace, or rounded left-only borders", async () => {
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
      violations.push(...findRoundedLeftBorderViolations(relPath, content));
    }

    if (violations.length > 0) {
      throw new Error(`Agua hygiene violations:\n${violations.join("\n")}`);
    }
    expect(violations).toEqual([]);
  });

  test("rounded left-only border rule rejects border-left + border-radius when other three borders are unset", () => {
    // Disallowed CSS patterns
    expect(
      findRoundedLeftBorderViolations(
        "styles.css",
        `.cot-thought { border-radius: 12px; border-left: 2px solid var(--border); }`,
      ),
    ).toHaveLength(1);
    expect(
      findRoundedLeftBorderViolations(
        "styles.css",
        `.callout { border: 0; border-left: 2px solid var(--border); border-radius: 10px; }`,
      ),
    ).toHaveLength(1);
    expect(
      findRoundedLeftBorderViolations(
        "styles.css",
        `.logical { border-inline-start: 2px solid color-mix(in oklch, var(--agua-accent) 20%, transparent); border-radius: 12px; }`,
      ),
    ).toHaveLength(1);
    expect(
      findRoundedLeftBorderViolations(
        "styles.css",
        `.shorthand { border-style: solid; border-width: 0 0 0 2px; border-radius: 12px; }`,
      ),
    ).toHaveLength(1);
    expect(
      findRoundedLeftBorderViolations(
        "styles.css",
        `.cleared { border: 1px solid var(--border); border-top: 0; border-right: 0; border-bottom: 0; border-radius: 12px; }`,
      ),
    ).toHaveLength(1);

    // Disallowed TSX inline styles & Tailwind utilities
    expect(
      findRoundedLeftBorderViolations(
        "Card.tsx",
        `<div style={{ borderLeft: "2px solid var(--border)", borderRadius: 12 }} />`,
      ),
    ).toHaveLength(1);
    expect(
      findRoundedLeftBorderViolations(
        "Card.tsx",
        `<div className="rounded-xl border-l-2 border-neutral-200" />`,
      ),
    ).toHaveLength(1);
    expect(
      findRoundedLeftBorderViolations(
        "Card.tsx",
        `<div className="rounded-lg border-0 border-s-2" />`,
      ),
    ).toHaveLength(1);

    // Allowed: all four borders set (border + accent border-left + border-radius)
    expect(
      findRoundedLeftBorderViolations(
        "styles.css",
        `.doc-expansion { border-radius: 14px; border: 1px solid var(--border); border-left: 3px solid var(--accent); }`,
      ),
    ).toEqual([]);
    // Allowed: other borders explicitly set alongside border-left
    expect(
      findRoundedLeftBorderViolations(
        "styles.css",
        `.partial { border-radius: 12px; border-left: 2px solid var(--border); border-bottom: 1px solid var(--border); }`,
      ),
    ).toEqual([]);
    // Allowed: border-left without border-radius
    expect(
      findRoundedLeftBorderViolations(
        "styles.css",
        `blockquote { padding-left: 12px; border-left: 2px solid var(--border); }`,
      ),
    ).toEqual([]);
    // Allowed: border-radius with zero/transparent border-left
    expect(
      findRoundedLeftBorderViolations(
        "styles.css",
        `.reset { border-radius: 12px; border-left: 0; }`,
      ),
    ).toEqual([]);
    expect(
      findRoundedLeftBorderViolations(
        "styles.css",
        `.ghost { border-radius: 12px; border-left: 2px solid transparent; }`,
      ),
    ).toEqual([]);
    // Allowed: modifier that only changes border-left-color without border-radius
    expect(
      findRoundedLeftBorderViolations(
        "styles.css",
        `.doc-expansion[data-streaming="true"] { border-left-color: var(--positive); }`,
      ),
    ).toEqual([]);
    // Allowed: TSX with full border or without radius
    expect(
      findRoundedLeftBorderViolations(
        "Card.tsx",
        `<div style={{ border: "1px solid var(--border)", borderLeft: "3px solid var(--accent)", borderRadius: 12 }} />`,
      ),
    ).toEqual([]);
    expect(
      findRoundedLeftBorderViolations(
        "Card.tsx",
        `<div className="rounded-xl border border-l-2 border-neutral-200" />`,
      ),
    ).toEqual([]);
    expect(
      findRoundedLeftBorderViolations(
        "Card.tsx",
        `<div className="border-l-2 border-neutral-200" />`,
      ),
    ).toEqual([]);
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
