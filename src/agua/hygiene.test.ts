import { describe, expect, test } from "bun:test";
import { AGUA_TYPE_PX, AGUA_TYPE_STEPS } from "./tokens/types";

const ALLOWED_FONT_SIZES = new Set<number>(Object.values(AGUA_TYPE_PX));
const ALLOWED_TYPE_VAR_NAMES = new Set<string>(
  AGUA_TYPE_STEPS.map((step) => `--agua-text-${step}`),
);
const ALLOWED_FONT_SIZE_LIST = AGUA_TYPE_STEPS.map((s) => `${AGUA_TYPE_PX[s]}px`).join(", ");
const ILLUSTRATIVE_TYPE_OPT_OUT = "agua-illustrative-type";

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

function isContractionApostrophe(content: string, index: number): boolean {
  return (
    content[index] === "'" &&
    index > 0 &&
    index + 1 < content.length &&
    /[A-Za-z]/.test(content[index - 1]!) &&
    /[A-Za-z]/.test(content[index + 1]!)
  );
}

function stripTsComments(content: string): string {
  let out = "";
  let i = 0;
  let quote: string | null = null;

  while (i < content.length) {
    const ch = content[i]!;
    const next = content[i + 1];

    if (quote) {
      out += ch;
      if (ch === "\\" && i + 1 < content.length) {
        out += content[++i];
      } else if (ch === quote || (quote !== "`" && ch === "\n")) {
        quote = null;
      }
      i++;
      continue;
    }

    if (ch === "/" && next === "/" && !(i > 0 && content[i - 1] === ":")) {
      out += " ";
      i += 2;
      while (i < content.length && content[i] !== "\n") i++;
      continue;
    }

    if (ch === "/" && next === "*") {
      out += " ";
      i += 2;
      while (i < content.length && !(content[i] === "*" && content[i + 1] === "/")) i++;
      i += 2;
      continue;
    }

    if ((ch === "'" && !isContractionApostrophe(content, i)) || ch === '"' || ch === "`") {
      quote = ch;
    }

    out += ch;
    i++;
  }

  return out;
}

const CSS_POPOVER_CLOSE_COMBINED_REGEX =
  /[.#][a-z0-9_-]*popover[a-z0-9_-]*(?:close|dismiss)(?:[-_]*(?:btn|button|icon|trigger))?(?=$|[\s>+~.:,\[])|[.#][a-z0-9_-]*(?:close|dismiss)[-_]+popover[a-z0-9_-]*(?=$|[\s>+~.:,\[])|\[(?:data-slot\s*=\s*["']?popover[-_](?:close|dismiss)["']?|data-popover[-_](?:close|dismiss)\b|popovertargetaction\s*=\s*["']?hide["']?)/i;

const CSS_POPOVER_CONTEXT_REGEX =
  /(?:^|[\s>+~])(?:\.[a-z0-9_-]*popover[a-z0-9_-]*|#[a-z0-9_-]*popover[a-z0-9_-]*|\[(?:popover\b|data-popover\b|data-slot\s*=\s*["']?popover))/i;

const CSS_CLOSE_TARGET_REGEX =
  /(?:^|[\s>+~])(?:[a-z0-9_-]*\.(?:[a-z0-9_-]*[-_])?(?:close|dismiss)(?:[-_](?:btn|button|icon|trigger))?(?=$|[\s>+~.:,\[])|\[aria-label[^\]=]*=\s*["'][^"']*(?:close|dismiss)[^"']*["']\])/i;

function isPopoverCloseCssSelector(selector: string): boolean {
  const trimmed = selector.trim();
  if (!trimmed) return false;
  if (CSS_POPOVER_CLOSE_COMBINED_REGEX.test(trimmed)) return true;
  return CSS_POPOVER_CONTEXT_REGEX.test(trimmed) && CSS_CLOSE_TARGET_REGEX.test(trimmed);
}

interface JsxTagToken {
  kind: "open" | "self-closing" | "close";
  tagName: string;
  attrs: string;
  start: number;
  end: number;
}

function scanJsxTags(code: string, offset = 0): JsxTagToken[] {
  const tokens: JsxTagToken[] = [];
  let i = 0;

  while (i < code.length) {
    if (code[i] !== "<") {
      i++;
      continue;
    }

    // Closing tag: </TagName>
    if (code[i + 1] === "/") {
      const closeMatch = /^<\/([A-Za-z][A-Za-z0-9_$-]*(?:\.[A-Za-z][A-Za-z0-9_$-]*)*)\s*>/.exec(
        code.slice(i),
      );
      if (closeMatch) {
        const len = closeMatch[0].length;
        tokens.push({
          kind: "close",
          tagName: closeMatch[1]!,
          attrs: "",
          start: offset + i,
          end: offset + i + len,
        });
        i += len;
        continue;
      }
      i++;
      continue;
    }

    // Skip TS generics / comparisons immediately preceded by an identifier or closing bracket
    if (i > 0 && /[A-Za-z0-9_$)\]]/.test(code[i - 1]!)) {
      i++;
      continue;
    }

    const openMatch = /^<([A-Za-z][A-Za-z0-9_$-]*(?:\.[A-Za-z][A-Za-z0-9_$-]*)*)(?=[\s/>])/.exec(
      code.slice(i),
    );
    if (!openMatch) {
      i++;
      continue;
    }

    const tagName = openMatch[1]!;
    let j = i + openMatch[0].length;
    let braceDepth = 0;
    let quote: string | null = null;
    let valid = true;
    let selfClosing = false;

    while (j < code.length) {
      const ch = code[j]!;
      if (quote) {
        if (ch === "\\" && j + 1 < code.length) {
          j += 2;
          continue;
        }
        if (ch === quote) quote = null;
        j++;
        continue;
      }

      if (ch === "'" || ch === '"' || ch === "`") {
        quote = ch;
        j++;
        continue;
      }

      if (ch === "{") {
        braceDepth++;
        j++;
        continue;
      }

      if (ch === "}") {
        if (braceDepth === 0) {
          valid = false;
          break;
        }
        braceDepth--;
        j++;
        continue;
      }

      if (braceDepth === 0) {
        if (ch === ";" || ch === "<") {
          valid = false;
          break;
        }
        if (ch === "/" && code[j + 1] === ">") {
          selfClosing = true;
          j += 2;
          break;
        }
        if (ch === ">") {
          j += 1;
          break;
        }
      }

      j++;
    }

    if (!valid || j > code.length || (braceDepth !== 0 || quote !== null)) {
      i++;
      continue;
    }

    const attrsEnd = selfClosing ? j - 2 : j - 1;
    const attrs = code.slice(i + openMatch[0].length, attrsEnd);
    tokens.push({
      kind: selfClosing ? "self-closing" : "open",
      tagName,
      attrs,
      start: offset + i,
      end: offset + j,
    });
    i = j;
  }

  return tokens;
}

const POPOVER_CLOSE_PRIMITIVE_TAG_REGEX =
  /^[A-Za-z0-9_$]*Popover(?:\.Close(?:Button)?|Close(?:Button)?)$/;

const POPOVER_TRIGGER_TAG_REGEX =
  /^[A-Za-z0-9_$]*Popover(?:\.Trigger|Trigger)$/;

const POPOVER_EXPLICIT_SURFACE_TAG_REGEX =
  /^[A-Za-z0-9_$]*Popover(?:\.(?:Popup|Content|Panel|Viewport|Positioner|Portal|Root)|Popup|Content|Panel|Viewport|Positioner|Portal)?$/;

function extractStringLiterals(input: string): string[] {
  const results: string[] = [];
  const regex = /"([^"\\]*(?:\\.[^"\\]*)*)"|'([^'\\]*(?:\\.[^'\\]*)*)'|`([^`\\]*(?:\\.[^`\\]*)*)`/g;
  for (const m of input.matchAll(regex)) {
    const val = m[1] ?? m[2] ?? m[3];
    if (val !== undefined) results.push(val);
  }
  return results;
}

function hasPopoverSurfaceClass(attrs: string): boolean {
  const classAttrRegex = /\bclassName\s*=\s*(?:"([^"]*)"|'([^']*)'|\{([\s\S]*?)\})/g;
  for (const m of attrs.matchAll(classAttrRegex)) {
    const rawValues =
      m[1] !== undefined
        ? [m[1]]
        : m[2] !== undefined
          ? [m[2]]
          : extractStringLiterals(m[3] ?? "");
    for (const raw of rawValues) {
      for (const token of raw.split(/\s+/).filter(Boolean)) {
        if (
          /^[a-z0-9_-]*popover[a-z0-9_-]*$/i.test(token) &&
          !/(?:^|[-_])(?:trigger|anchor)$/i.test(token)
        ) {
          return true;
        }
      }
    }
  }
  return false;
}

function isPopoverSurfaceOpenTag(tagName: string, attrs: string): boolean {
  if (POPOVER_TRIGGER_TAG_REGEX.test(tagName) || POPOVER_CLOSE_PRIMITIVE_TAG_REGEX.test(tagName)) {
    return false;
  }
  if (POPOVER_EXPLICIT_SURFACE_TAG_REGEX.test(tagName)) {
    return true;
  }
  if (/(?:^|\s)popover(?=\s|$|=)/.test(attrs)) {
    return true;
  }
  if (/(?:^|\s)data-popover(?=\s|$|=)/i.test(attrs)) {
    return true;
  }
  if (/\bdata-slot\s*=\s*(?:["'`]|\{\s*["'`])popover(?![-_]*(?:trigger|anchor)\b)[^"'`]*["'`]/i.test(attrs)) {
    return true;
  }
  return hasPopoverSurfaceClass(attrs);
}

function isInteractiveButtonTag(tagName: string, attrs: string): boolean {
  if (POPOVER_CLOSE_PRIMITIVE_TAG_REGEX.test(tagName)) return false;
  if (tagName === "Button" || tagName === "Pressable" || tagName === "button") return true;
  if (/(?:Button|Btn)$/.test(tagName)) return true;
  if (/\brole\s*=\s*(?:["'`]button["'`]|\{\s*["'`]button["'`]\s*\})/.test(attrs)) return true;
  return false;
}

const CLOSE_BUTTON_TAG_REGEX =
  /^(?:[A-Za-z0-9_$]*\.)?(?:[A-Za-z0-9_$]*?(?:^|[a-z_.]))?(?:Close|Dismiss)(?:Icon)?(?:Button|Btn)$/;

const CLOSE_BUTTON_CLASS_REGEX =
  /\b(?:[a-z0-9_-]*[-_])?(?:close|dismiss)(?:[-_](?:btn|button|icon|trigger))?\b|\bbtn[-_](?:close|dismiss)\b/i;

const EXPLICIT_CLOSE_LABEL_REGEX =
  /^(?:close(?:\s+.*)?|dismiss(?:\s+(?:popover|popup|panel|menu|overlay|card|dialog|sheet|tooltip|this))?|hide\s+(?:popover|popup|panel|menu|overlay|card|sheet))$/i;

const EXPLICIT_NON_CLOSE_ACTION_REGEX =
  /^(?:clear|remove|delete|reset|deselect|unselect|unlink|unpin|detach|revoke|drop|strip|erase|dismiss\s+(?!popover\b|popup\b|panel\b|menu\b|overlay\b|card\b|dialog\b|sheet\b|tooltip\b|this\b).+)\b/i;

const UNCONDITIONAL_CLOSE_ICON_REGEX = /<(?:CloseIcon|DismissIcon)\b/;
const GENERIC_X_ICON_REGEX = /<(?:X|XIcon|XMarkIcon|CrossIcon|Cross1Icon|Cross2Icon)\b/;
const STANDALONE_CLOSE_GLYPH_REGEX =
  /^(?:×|✕|✖|╳|&times;|&#215;|&#x0*d7;|&#x2715;|&#10005;|\\u00d7|\\u2715)$/i;

function extractButtonLabels(attrs: string, rawChildren: string): {
  labels: string[];
  plainText: string;
} {
  const labels: string[] = [];

  const attrExtractors = [
    /\bcommand\s*=\s*\{\s*command\(\s*(["'`])((?:\\.|(?!\1)[^\\])*)\1/g,
    /\b(?:aria-label|title|label)\s*=\s*(["'])((?:\\.|(?!\1)[^\\])*)\1/g,
    /\b(?:aria-label|title|label)\s*=\s*\{\s*(?:(?:label|data)\(\s*)?(["'`])((?:\\.|(?!\1)[^\\])*)\1/g,
  ];

  for (const regex of attrExtractors) {
    for (const m of attrs.matchAll(regex)) {
      const val = (m[2] ?? "").trim();
      if (val) labels.push(val);
    }
  }

  // Strip JSX tags and unwrap simple JSX string expressions like {"×"}
  const withoutTags = rawChildren.replace(/<[^>]*>/g, " ");
  const unwrapped = withoutTags.replace(
    /\{\s*(["'`])((?:\\.|(?!\1)[^\\])*)\1\s*\}/g,
    "$2",
  );
  const plainText = unwrapped.replace(/\s+/g, " ").trim();
  if (plainText) labels.push(plainText);

  return { labels, plainText };
}

function getButtonCloseViolationReason(
  tagName: string,
  attrs: string,
  rawChildren: string,
): string | null {
  if (CLOSE_BUTTON_TAG_REGEX.test(tagName)) {
    return `close button component <${tagName}> inside popover`;
  }

  const classOrTestIdRegex =
    /\b(?:className|data-slot|data-testid)\s*=\s*(?:"([^"]*)"|'([^']*)'|\{([\s\S]*?)\})/g;
  for (const m of attrs.matchAll(classOrTestIdRegex)) {
    const rawValues =
      m[1] !== undefined
        ? [m[1]]
        : m[2] !== undefined
          ? [m[2]]
          : extractStringLiterals(m[3] ?? "");
    for (const raw of rawValues) {
      if (CLOSE_BUTTON_CLASS_REGEX.test(raw)) {
        return `close button (${raw.trim()}) inside popover`;
      }
    }
  }

  const { labels, plainText } = extractButtonLabels(attrs, rawChildren);

  for (const text of labels) {
    if (EXPLICIT_CLOSE_LABEL_REGEX.test(text)) {
      return `close/dismiss button ("${text}") inside popover`;
    }
  }

  const combinedMarkup = `${attrs}\n${rawChildren}`;
  if (UNCONDITIONAL_CLOSE_ICON_REGEX.test(combinedMarkup)) {
    return `close icon button inside popover`;
  }

  const hasExplicitNonCloseAction = labels.some((text) =>
    EXPLICIT_NON_CLOSE_ACTION_REGEX.test(text),
  );

  if (!hasExplicitNonCloseAction) {
    if (GENERIC_X_ICON_REGEX.test(combinedMarkup)) {
      return `× close icon button inside popover`;
    }
    if (STANDALONE_CLOSE_GLYPH_REGEX.test(plainText)) {
      return `× close button inside popover`;
    }
  }

  return null;
}

function extractBalancedBlock(code: string, openIndex: number): number {
  const openCh = code[openIndex];
  const closeCh = openCh === "{" ? "}" : openCh === "(" ? ")" : "";
  if (!closeCh) return openIndex;

  let depth = 0;
  let quote: string | null = null;
  for (let i = openIndex; i < code.length; i++) {
    const ch = code[i]!;
    if (quote) {
      if (ch === "\\" && i + 1 < code.length) {
        i++;
        continue;
      }
      if (ch === quote || (quote !== "`" && ch === "\n")) quote = null;
      continue;
    }
    if ((ch === "'" && !isContractionApostrophe(code, i)) || ch === '"' || ch === "`") {
      quote = ch;
      continue;
    }
    if (ch === openCh) depth++;
    else if (ch === closeCh) {
      depth--;
      if (depth === 0) return i + 1;
    }
  }
  return code.length;
}

function findCustomPopoverComponentSpans(code: string): Array<{ start: number; end: number }> {
  const spans: Array<{ start: number; end: number }> = [];
  const fnRegex =
    /(?:export\s+(?:default\s+)?)?function\s+[A-Z][A-Za-z0-9_]*Popover[A-Za-z0-9_]*\s*(?:<[^>]*>)?\s*\(/g;
  const constRegex =
    /(?:export\s+)?const\s+[A-Z][A-Za-z0-9_]*Popover[A-Za-z0-9_]*\s*(?::[^=]+)?=\s*(?:(?:React\.)?(?:memo|forwardRef)\s*(?:<[^>]*>)?\s*\(\s*)?(?:function\b|\(|[A-Za-z_$][A-Za-z0-9_$]*\s*=>)/g;

  const findBodyFrom = (searchStart: number) => {
    // Advance past parameter list if starting at "("
    let idx = searchStart;
    if (code[idx] === "(") {
      idx = extractBalancedBlock(code, idx);
    }
    // Look for "{" or "=> (" / "=> {"
    while (idx < code.length) {
      const ch = code[idx]!;
      if (ch === "{") {
        const end = extractBalancedBlock(code, idx);
        spans.push({ start: idx, end });
        return;
      }
      if (ch === "=" && code[idx + 1] === ">") {
        idx += 2;
        while (idx < code.length && /\s/.test(code[idx]!)) idx++;
        if (code[idx] === "{" || code[idx] === "(") {
          const end = extractBalancedBlock(code, idx);
          spans.push({ start: idx, end });
        }
        return;
      }
      if (ch === ";") return;
      idx++;
    }
  };

  for (const m of code.matchAll(fnRegex)) {
    const parenIdx = (m.index ?? 0) + m[0].length - 1;
    findBodyFrom(parenIdx);
  }
  for (const m of code.matchAll(constRegex)) {
    const endOfMatch = (m.index ?? 0) + m[0].length;
    const lastCh = m[0][m[0].length - 1];
    if (lastCh === "(") {
      findBodyFrom(endOfMatch - 1);
    } else if (m[0].endsWith("=>")) {
      findBodyFrom(endOfMatch - 2);
    } else {
      // `function` keyword
      const parenIdx = code.indexOf("(", endOfMatch);
      if (parenIdx !== -1) findBodyFrom(parenIdx);
    }
  }

  return spans;
}

function stripTriggerPropAttr(attrs: string): string {
  const triggerRegex = /\btrigger\s*=\s*\{/g;
  let result = "";
  let lastIndex = 0;

  for (const m of attrs.matchAll(triggerRegex)) {
    const start = m.index ?? 0;
    const braceStart = start + m[0].length - 1;
    const braceEnd = extractBalancedBlock(attrs, braceStart);
    result += attrs.slice(lastIndex, start) + " ";
    lastIndex = braceEnd;
  }

  return result + attrs.slice(lastIndex);
}

function scanPopoverFragment(
  relPath: string,
  code: string,
  inPopoverInitially: boolean,
  violations: string[],
): void {
  const tokens = scanJsxTags(code);
  const stack: Array<{
    tagName: string;
    isPopoverSurface: boolean;
    isTrigger: boolean;
  }> = [];

  let popoverDepth = inPopoverInitially ? 1 : 0;
  let triggerDepth = 0;

  for (let idx = 0; idx < tokens.length; idx++) {
    const tok = tokens[idx]!;

    if (tok.kind === "close") {
      // Pop matching tag from stack
      for (let s = stack.length - 1; s >= 0; s--) {
        const entry = stack[s]!;
        if (entry.tagName === tok.tagName) {
          for (let k = stack.length - 1; k >= s; k--) {
            const popped = stack.pop()!;
            if (popped.isPopoverSurface) popoverDepth--;
            if (popped.isTrigger) triggerDepth--;
          }
          break;
        }
      }
      continue;
    }

    const isTrigger = POPOVER_TRIGGER_TAG_REGEX.test(tok.tagName);
    const isSurface = isPopoverSurfaceOpenTag(tok.tagName, tok.attrs);

    // Check buttons inside a popover surface (and outside triggers)
    if (popoverDepth > 0 && triggerDepth === 0 && isInteractiveButtonTag(tok.tagName, tok.attrs)) {
      let rawChildren = "";
      if (tok.kind === "open") {
        // Find matching closing tag for this button to inspect its children
        let nested = 1;
        let closeTok: JsxTagToken | null = null;
        for (let k = idx + 1; k < tokens.length; k++) {
          const candidate = tokens[k]!;
          if (candidate.tagName === tok.tagName) {
            if (candidate.kind === "open") nested++;
            else if (candidate.kind === "close") {
              nested--;
              if (nested === 0) {
                closeTok = candidate;
                break;
              }
            }
          }
        }
        if (closeTok) {
          rawChildren = code.slice(tok.end, closeTok.start);
        }
      }

      const reason = getButtonCloseViolationReason(tok.tagName, tok.attrs, rawChildren);
      if (reason) {
        violations.push(
          `${relPath}: ${reason} — popovers must dismiss via click-outside or Esc`,
        );
      }
    } else if (!isTrigger && tok.attrs.includes("<")) {
      // Recurse into JSX expressions inside non-trigger, non-button attributes (e.g. body={...}),
      // stripping `trigger={...}` on Popover so toggle triggers aren't scanned as popover body.
      const nextInPopover = (popoverDepth > 0 || isSurface) && triggerDepth === 0;
      const attrsToScan = isSurface ? stripTriggerPropAttr(tok.attrs) : tok.attrs;
      if (attrsToScan.includes("<")) {
        scanPopoverFragment(relPath, attrsToScan, nextInPopover, violations);
      }
    }

    if (tok.kind === "open") {
      if (isSurface) popoverDepth++;
      if (isTrigger) triggerDepth++;
      stack.push({
        tagName: tok.tagName,
        isPopoverSurface: isSurface,
        isTrigger,
      });
    }
  }
}

export function findPopoverCloseButtonViolations(relPath: string, content: string): string[] {
  const violations: string[] = [];

  if (relPath.endsWith(".css")) {
    const stripped = content.replace(/\/\*[\s\S]*?\*\//g, "");
    for (const match of stripped.matchAll(CSS_RULE_REGEX)) {
      const selectorList = (match[1] ?? "").trim();
      const selectors = selectorList.split(",").map((s) => s.trim()).filter(Boolean);
      const badSelectors = selectors.filter((s) => isPopoverCloseCssSelector(s));
      if (badSelectors.length > 0) {
        violations.push(
          `${relPath}: popover close button selector (${badSelectors.join(", ")}) — popovers must dismiss via click-outside or Esc`,
        );
      }
    }
    return violations;
  }

  const code = stripTsComments(content);

  // 1. Explicit Popover.Close / PopoverClose JSX primitives anywhere in file
  const closePrimitiveTagRegex =
    /<([A-Za-z0-9_$]*Popover(?:\.Close(?:Button)?|Close(?:Button)?))(?=\s|\/|>)/g;
  let sawPopoverCloseTag = false;
  for (const match of code.matchAll(closePrimitiveTagRegex)) {
    sawPopoverCloseTag = true;
    violations.push(
      `${relPath}: <${match[1]}> is forbidden — popovers must dismiss via click-outside or Esc`,
    );
  }

  // Catch aliased PopoverClose imports or direct popover/close subpath imports
  if (!sawPopoverCloseTag) {
    const closeSubpathImportRegex = /from\s+["'][^"']*popover\/close[^"']*["']/g;
    for (const _ of code.matchAll(closeSubpathImportRegex)) {
      violations.push(
        `${relPath}: importing popover/close is forbidden — popovers must dismiss via click-outside or Esc`,
      );
    }
    const namedPopoverCloseImportRegex = /import\s+\{[^}]*\bPopoverClose\b[^}]*\}/g;
    for (const _ of code.matchAll(namedPopoverCloseImportRegex)) {
      violations.push(
        `${relPath}: importing PopoverClose is forbidden — popovers must dismiss via click-outside or Esc`,
      );
    }
  }

  // 2. Native HTML Popover API close action: popoverTargetAction="hide"
  const popoverHideActionRegex =
    /\bpopoverTargetAction\s*=\s*(?:["'`]hide["'`]|\{\s*["'`]hide["'`]\s*\})/gi;
  for (const _ of code.matchAll(popoverHideActionRegex)) {
    violations.push(
      `${relPath}: popoverTargetAction="hide" close button is forbidden — popovers must dismiss via click-outside or Esc`,
    );
  }

  // 3. Scan explicit popover JSX containers (Popover.Popup, PopoverContent, popover attr, popover classes, etc.)
  scanPopoverFragment(relPath, code, false, violations);

  // 4. Scan custom *Popover components that don't use explicit popover container tags/classes
  for (const span of findCustomPopoverComponentSpans(code)) {
    const body = code.slice(span.start, span.end);
    const bodyTokens = scanJsxTags(body);
    const hasExplicitSurface = bodyTokens.some(
      (t) => t.kind !== "close" && isPopoverSurfaceOpenTag(t.tagName, t.attrs),
    );
    if (!hasExplicitSurface) {
      scanPopoverFragment(relPath, body, true, violations);
    }
  }

  return violations;
}

const CSS_FONT_SIZE_DECL_REGEX = /\bfont-size\s*:\s*([^;{}]+)/gi;
const TS_INLINE_FONT_SIZE_REGEX =
  /\bfontSize\s*:\s*(?:(\d+(?:\.\d+)?)\b|["'](\d+(?:\.\d+)?)(px|rem)["'])/g;
const TAILWIND_ARBITRARY_TEXT_SIZE_REGEX = /\btext-\[(\d+(?:\.\d+)?)(px|rem)\]/g;
const TAILWIND_SUB12_TEXT_REGEX = /\btext-(?:2xs|3xs)\b/g;

function getLineAtOffset(content: string, offset: number): { lineNumber: number; lineText: string } {
  const before = content.slice(0, offset);
  const lineNumber = before.split("\n").length;
  const lineStart = before.lastIndexOf("\n") + 1;
  const nextNewline = content.indexOf("\n", offset);
  const lineEnd = nextNewline === -1 ? content.length : nextNewline;
  return { lineNumber, lineText: content.slice(lineStart, lineEnd) };
}

function maskCssComments(css: string): string {
  return css.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, " "));
}

function maskTsComments(code: string): string {
  return code
    .replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, " "))
    .replace(/(^|[^:\\])\/\/[^\n]*/g, (m, prefix: string) => prefix + " ".repeat(m.length - prefix.length));
}

export function findFontSizeViolations(relPath: string, content: string): string[] {
  const violations: string[] = [];

  if (relPath.endsWith(".css")) {
    const isCoreStylesheet = relPath === "agua/styles/agua.css";
    const masked = maskCssComments(content);

    for (const match of masked.matchAll(CSS_FONT_SIZE_DECL_REGEX)) {
      const offset = match.index ?? 0;
      const { lineNumber, lineText } = getLineAtOffset(content, offset);
      if (lineText.includes(ILLUSTRATIVE_TYPE_OPT_OUT)) continue;

      const rawValue = stripCssImportant(match[1] ?? "");
      if (/^(?:inherit|initial|unset|revert|revert-layer)$/i.test(rawValue)) continue;

      const varMatch = rawValue.match(/^var\(\s*(--[a-z0-9-]+)\s*\)$/i);
      if (varMatch) {
        if (!ALLOWED_TYPE_VAR_NAMES.has(varMatch[1]!)) {
          violations.push(
            `${relPath}:${lineNumber}: font-size ${rawValue} is not an Agua type token (allowed: ${[...ALLOWED_TYPE_VAR_NAMES].join(", ")})`,
          );
        }
        continue;
      }

      const pxMatch = rawValue.match(/^(\d+(?:\.\d+)?)px$/i);
      if (pxMatch) {
        const px = Number(pxMatch[1]);
        if (isCoreStylesheet) {
          violations.push(
            `${relPath}:${lineNumber}: raw font-size ${rawValue} in core stylesheet — use var(--agua-text-*)`,
          );
        } else if (!ALLOWED_FONT_SIZES.has(px)) {
          violations.push(
            `${relPath}:${lineNumber}: font-size ${rawValue} is off the 6-size Agua type ramp (${ALLOWED_FONT_SIZE_LIST}; min 12px unless marked ${ILLUSTRATIVE_TYPE_OPT_OUT})`,
          );
        }
        continue;
      }

      const remMatch = rawValue.match(/^(\d+(?:\.\d+)?)rem$/i);
      if (remMatch) {
        const px = Math.round(Number(remMatch[1]) * 16 * 1000) / 1000;
        if (isCoreStylesheet || !ALLOWED_FONT_SIZES.has(px)) {
          violations.push(
            `${relPath}:${lineNumber}: font-size ${rawValue} (${px}px) is off the 6-size Agua type ramp (${ALLOWED_FONT_SIZE_LIST}; min 12px unless marked ${ILLUSTRATIVE_TYPE_OPT_OUT})`,
          );
        }
        continue;
      }

      violations.push(
        `${relPath}:${lineNumber}: font-size ${rawValue} must use var(--agua-text-*) or an Agua type ramp step (${ALLOWED_FONT_SIZE_LIST})`,
      );
    }

    return violations;
  }

  const masked = maskTsComments(content);

  for (const match of masked.matchAll(TS_INLINE_FONT_SIZE_REGEX)) {
    const offset = match.index ?? 0;
    const { lineNumber, lineText } = getLineAtOffset(content, offset);
    if (lineText.includes(ILLUSTRATIVE_TYPE_OPT_OUT)) continue;

    const px =
      match[1] !== undefined
        ? Number(match[1])
        : match[3] === "rem"
          ? Math.round(Number(match[2]) * 16 * 1000) / 1000
          : Number(match[2]);

    if (!ALLOWED_FONT_SIZES.has(px)) {
      violations.push(
        `${relPath}:${lineNumber}: fontSize ${px}px is off the 6-size Agua type ramp (${ALLOWED_FONT_SIZE_LIST}; min 12px unless marked ${ILLUSTRATIVE_TYPE_OPT_OUT})`,
      );
    }
  }

  for (const match of masked.matchAll(TAILWIND_ARBITRARY_TEXT_SIZE_REGEX)) {
    const offset = match.index ?? 0;
    const { lineNumber, lineText } = getLineAtOffset(content, offset);
    if (lineText.includes(ILLUSTRATIVE_TYPE_OPT_OUT)) continue;

    const px =
      match[2] === "rem"
        ? Math.round(Number(match[1]) * 16 * 1000) / 1000
        : Number(match[1]);

    if (!ALLOWED_FONT_SIZES.has(px)) {
      violations.push(
        `${relPath}:${lineNumber}: ${match[0]} (${px}px) is off the 6-size Agua type ramp (${ALLOWED_FONT_SIZE_LIST}; min 12px unless marked ${ILLUSTRATIVE_TYPE_OPT_OUT})`,
      );
    }
  }

  for (const match of masked.matchAll(TAILWIND_SUB12_TEXT_REGEX)) {
    const offset = match.index ?? 0;
    const { lineNumber, lineText } = getLineAtOffset(content, offset);
    if (lineText.includes(ILLUSTRATIVE_TYPE_OPT_OUT)) continue;

    violations.push(
      `${relPath}:${lineNumber}: ${match[0]} is below the 12px floor (allowed: ${ALLOWED_FONT_SIZE_LIST})`,
    );
  }

  return violations;
}

describe("agua repo-wide hygiene ratchet", () => {
  test("product code outside src/agua/ has no cursor-pointer, raw form/button elements, non-code monospace, rounded left-only borders, or popover close buttons", async () => {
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
      violations.push(...findPopoverCloseButtonViolations(relPath, content));
    }

    if (violations.length > 0) {
      throw new Error(`Agua hygiene violations:\n${violations.join("\n")}`);
    }
    expect(violations).toEqual([]);
  });

  test("all source files adhere to the 6-size Agua type ramp (12 / 14 / 16 / 20 / 24 / 32px, 12px floor)", async () => {
    const violations: string[] = [];
    const glob = new Bun.Glob("**/*.{ts,tsx,css}");
    const sourceRoot = `${import.meta.dir}/..`;

    for await (const relPath of glob.scan({ cwd: sourceRoot, onlyFiles: true })) {
      if (relPath.includes(".test.")) continue;
      const content = await Bun.file(`${sourceRoot}/${relPath}`).text();
      violations.push(...findFontSizeViolations(relPath, content));
    }

    // Verify agua.css defines exactly the 6 canonical --agua-text-* tokens matching AGUA_TYPE_PX
    const aguaCss = await Bun.file(`${sourceRoot}/agua/styles/agua.css`).text();
    const definedVars = new Map<string, number>();
    for (const m of aguaCss.matchAll(/(--agua-text-[a-z0-9-]+)\s*:\s*(\d+(?:\.\d+)?)px\s*;/gi)) {
      definedVars.set(m[1]!, Number(m[2]));
    }
    expect(definedVars.size).toBe(AGUA_TYPE_STEPS.length);
    for (const step of AGUA_TYPE_STEPS) {
      expect(definedVars.get(`--agua-text-${step}`)).toBe(AGUA_TYPE_PX[step]);
    }

    if (violations.length > 0) {
      throw new Error(`Agua type ramp violations:\n${violations.join("\n")}`);
    }
    expect(violations).toEqual([]);
  });

  test("type-ramp rule rejects sub-12px and off-ramp font sizes while allowing the 6 ramp steps and illustrative opt-out", () => {
    // Disallowed CSS sizes (< 12px and off-ramp)
    expect(findFontSizeViolations("styles.css", `.badge { font-size: 11.5px; }`)).toHaveLength(1);
    expect(findFontSizeViolations("styles.css", `.caption { font-size: 10px; }`)).toHaveLength(1);
    expect(findFontSizeViolations("styles.css", `.label { font-size: 15px; }`)).toHaveLength(1);
    expect(findFontSizeViolations("styles.css", `.hero { font-size: 40px; }`)).toHaveLength(1);
    expect(findFontSizeViolations("styles.css", `.tiny { font-size: 0.625rem; }`)).toHaveLength(1);
    expect(
      findFontSizeViolations("agua/styles/agua.css", `.agua-btn { font-size: 16px; }`),
    ).toHaveLength(1);

    // Disallowed TSX inline & Tailwind sizes
    expect(findFontSizeViolations("Card.tsx", `<span style={{ fontSize: 11 }} />`)).toHaveLength(1);
    expect(findFontSizeViolations("Card.tsx", `<span style={{ fontSize: "13px" }} />`)).toHaveLength(1);
    expect(findFontSizeViolations("Card.tsx", `<span className="text-[10px]" />`)).toHaveLength(1);
    expect(findFontSizeViolations("Card.tsx", `<span className="text-2xs" />`)).toHaveLength(1);

    // Allowed CSS tokens, ramp sizes, and illustrative opt-out
    expect(
      findFontSizeViolations("agua/styles/agua.css", `.agua-btn { font-size: var(--agua-text-md); }`),
    ).toEqual([]);
    expect(
      findFontSizeViolations("styles.css", `.a { font-size: 12px; } .b { font-size: 1rem; } .c { font-size: 32px; }`),
    ).toEqual([]);
    expect(
      findFontSizeViolations("styles.css", `.wordmark { font-size: 56px; /* agua-illustrative-type */ }`),
    ).toEqual([]);

    // Allowed TSX ramp sizes, tokens, and illustrative opt-out
    expect(
      findFontSizeViolations("Card.tsx", `<span style={{ fontSize: 16 }} />`),
    ).toEqual([]);
    expect(
      findFontSizeViolations("Card.tsx", `<span style={{ fontSize: AGUA_TYPE_VAR.md }} />`),
    ).toEqual([]);
    expect(
      findFontSizeViolations("Card.tsx", `<span style={{ fontSize: 56 }} /* agua-illustrative-type */ />`),
    ).toEqual([]);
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

  test("popover close-button rule rejects close/dismiss buttons in popovers while allowing valid popover actions", () => {
    // Disallowed: Base UI / Radix popover close primitives
    expect(
      findPopoverCloseButtonViolations(
        "FilterPopover.tsx",
        `<Popover.Root><Popover.Popup><Popover.Close>Done</Popover.Close></Popover.Popup></Popover.Root>`,
      ),
    ).toHaveLength(1);
    expect(
      findPopoverCloseButtonViolations(
        "FilterPopover.tsx",
        `<PopoverContent><PopoverClose aria-label="Close" /></PopoverContent>`,
      ),
    ).toHaveLength(1);
    expect(
      findPopoverCloseButtonViolations(
        "FilterPopover.tsx",
        `import { PopoverClose as DismissBtn } from "@radix-ui/react-popover";\nexport const x = <DismissBtn />;`,
      ),
    ).toHaveLength(1);
    // Disallowed: native HTML Popover API hide target action
    expect(
      findPopoverCloseButtonViolations(
        "Menu.tsx",
        `<div popover="auto" id="m"><Button popoverTarget="m" popoverTargetAction="hide" /></div>`,
      ),
    ).toHaveLength(1);
    // Disallowed: Dismiss / Close / × icon buttons inside Base UI, native, class-based, or custom *Popover components
    expect(
      findPopoverCloseButtonViolations(
        "Toolbar.tsx",
        `<Popover.Popup>
          <div className="header">
            <h3>Filters</h3>
            <Button kind="icon" command={command("Dismiss")} icon={<XIcon />} onPress={() => setOpen(false)} />
          </div>
        </Popover.Popup>`,
      ),
    ).toHaveLength(1);
    expect(
      findPopoverCloseButtonViolations(
        "Toolbar.tsx",
        `<Popover.Popup>
          <Button kind="icon" command={command("Done")} icon={<XIcon />} onPress={() => setOpen(false)} />
        </Popover.Popup>`,
      ),
    ).toHaveLength(1);
    expect(
      findPopoverCloseButtonViolations(
        "Toolbar.tsx",
        `<div className="filter-popover">
          <Pressable aria-label={label("Close filters")} onPress={() => setOpen(false)}>×</Pressable>
        </div>`,
      ),
    ).toHaveLength(1);
    expect(
      findPopoverCloseButtonViolations(
        "Toolbar.tsx",
        `<div popover="auto">
          <Pressable onPress={hide}>×</Pressable>
        </div>`,
      ),
    ).toHaveLength(1);
    expect(
      findPopoverCloseButtonViolations(
        "AccountPopover.tsx",
        `export function AccountPopover({ onClose }: { onClose: () => void }) {
          return (
            <div className="panel">
              <Button kind="icon" command={command("Dismiss popover")} icon={<CloseIcon />} onPress={onClose} />
            </div>
          );
        }`,
      ),
    ).toHaveLength(1);
    expect(
      findPopoverCloseButtonViolations(
        "Toolbar.tsx",
        `<Popover.Popup>
          <p>Don't forget to save</p>
          <Pressable className="popover-close-btn" onPress={() => setOpen(false)}><svg /></Pressable>
        </Popover.Popup>`,
      ),
    ).toHaveLength(1);
    // Disallowed: CSS selectors for popover close buttons
    expect(
      findPopoverCloseButtonViolations(
        "styles.css",
        `.popover-close { position: absolute; top: 8px; right: 8px; }`,
      ),
    ).toHaveLength(1);
    expect(
      findPopoverCloseButtonViolations(
        "styles.css",
        `.filter-popover .close-btn { opacity: 0.7; }`,
      ),
    ).toHaveLength(1);
    expect(
      findPopoverCloseButtonViolations(
        "styles.css",
        `[popover] .dismiss-button:hover { opacity: 1; }`,
      ),
    ).toHaveLength(1);

    // Allowed: Popover without close buttons (dismiss via click-outside / Esc)
    expect(
      findPopoverCloseButtonViolations(
        "FilterPopover.tsx",
        `export function FilterPopover() {
          return (
            <Popover.Root>
              <Popover.Trigger render={<Button kind="icon" command={command("Filters")} icon={open ? <XIcon /> : <FilterIcon />} />} />
              <Popover.Portal>
                <Popover.Positioner>
                  <Popover.Popup className="filter-popover">
                    <Popover.Title>Filters</Popover.Title>
                    <Button kind="label" command={command("Cancel")} onPress={() => setOpen(false)} />
                    <Button kind="label" variant="solid" command={command("Apply filters")} onPress={apply} />
                  </Popover.Popup>
                </Popover.Positioner>
              </Popover.Portal>
            </Popover.Root>
          );
        }`,
      ),
    ).toEqual([]);
    // Allowed: clear/remove field or item buttons using X icon inside a popover
    expect(
      findPopoverCloseButtonViolations(
        "SearchPopover.tsx",
        `<Popover.Popup>
          <Button kind="icon" command={command("Clear search")} icon={<XIcon />} onPress={() => setQuery("")} />
          <Button kind="icon" command={command("Remove filter")} icon={<X />} onPress={() => removeFilter(id)} />
          <Button kind="label" command={command("Dismiss all")} onPress={dismissAllNotifications} />
          <Button kind="option" label={data("2×")} onPress={() => setSpeed(2)} />
        </Popover.Popup>`,
      ),
    ).toEqual([]);
    // Allowed: comments mentioning Popover.Close (even after contractions in JSX text)
    expect(
      findPopoverCloseButtonViolations(
        "Notes.tsx",
        `export function NotesPopover() {
          return (
            <Popover.Popup>
              <p>Don't forget to visit https://example.com</p>
            </Popover.Popup>
          );
        }
        // Never render <Popover.Close> inside a popover`,
      ),
    ).toEqual([]);
    // Allowed: Popover.Trigger wrapping a toggle button with children
    expect(
      findPopoverCloseButtonViolations(
        "TogglePopover.tsx",
        `<Popover.Root>
          <Popover.Trigger>
            <Button kind="icon" command={command("Toggle menu")} icon={open ? <XIcon /> : <MenuIcon />} />
          </Popover.Trigger>
          <Popover.Popup>
            <p>Options</p>
          </Popover.Popup>
        </Popover.Root>`,
      ),
    ).toEqual([]);
    // Disallowed: popover nested inside a JSX prop (e.g. Modal body)
    expect(
      findPopoverCloseButtonViolations(
        "Nested.tsx",
        `<Modal body={<Popover.Popup><Button kind="icon" command={command("Dismiss")} icon={<XIcon />} /></Popover.Popup>} />`,
      ),
    ).toHaveLength(1);
    // Disallowed: contraction inside a custom *Popover component does not break block scanning
    expect(
      findPopoverCloseButtonViolations(
        "CustomPopover.tsx",
        `export function HelpPopover({ onClose }: { onClose: () => void }) {
          return (
            <div className="panel">
              <p>Don't miss this tip</p>
              <Pressable onPress={onClose}>×</Pressable>
            </div>
          );
        }`,
      ),
    ).toHaveLength(1);
    // Allowed: Agua Popover with toggle icon trigger and clean body
    expect(
      findPopoverCloseButtonViolations(
        "AguaPopoverUsage.tsx",
        `<Popover
          trigger={<Button kind="icon" command={command("Filters")} icon={open ? <XIcon /> : <FilterIcon />} />}
          title={label("Filters")}
          body={<Button kind="label" command={command("Reset filters")} onPress={reset} />}
        />`,
      ),
    ).toEqual([]);
    // Disallowed: close button smuggled inside Agua Popover body prop
    expect(
      findPopoverCloseButtonViolations(
        "AguaPopoverBadBody.tsx",
        `<Popover
          trigger={<Button kind="label" command={command("Filters")} />}
          title={label("Filters")}
          body={<Button kind="icon" command={command("Dismiss")} icon={<XIcon />} onPress={() => setOpen(false)} />}
        />`,
      ),
    ).toHaveLength(1);
    // Allowed: CSS state selectors for closed/closing popovers (not close buttons)
    expect(
      findPopoverCloseButtonViolations(
        "styles.css",
        `.filter-popover[data-closed], .filter-popover[data-state="closed"], .filter-popover.is-closing { opacity: 0; }`,
      ),
    ).toEqual([]);
  });
});
