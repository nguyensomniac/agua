/**
 * Agua's 4-type UX copy system:
 *
 * 1. Command — imperative action (sync `{ label }`, or async `{ label, progress }`)
 * 2. Label   — short single-line UI text (no trailing period)
 * 3. Prose   — full sentences with normal punctuation
 * 4. Data    — raw runtime values ("$500", "0x71C9…", "Nov 18"), exempt from copy rules
 */

declare const copyBrand: unique symbol;

export type SyncCommand<Text extends string = string> = {
  readonly [copyBrand]: "Command";
  readonly kind: "sync";
  readonly label: Text;
};

export type AsyncCommand<Text extends string = string> = {
  readonly [copyBrand]: "Command";
  readonly kind: "async";
  readonly label: Text;
  readonly progress: string;
};

export type Command<Text extends string = string> =
  | SyncCommand<Text>
  | AsyncCommand<Text>;

/** Short single-line UI text: headings, field labels, status pills, subtitles, errors. */
export type Label = string & { readonly [copyBrand]: "Label" };

/** Full declarative sentences: modal descriptions, consequences, body explanations. */
export type Prose = string & { readonly [copyBrand]: "Prose" };

/** Raw runtime data: amounts, wallet addresses, dates, codes. Never linted as prose. */
export type Data = string & { readonly [copyBrand]: "Data" };

/** Compile-time guard rejecting "Close" / "Close …" on modal footer buttons. */
export type NonCloseCommand<C extends Command> =
  C extends Command<infer Text>
    ? Lowercase<Text> extends "close" | `close ${string}`
      ? {
          readonly __aguaError: "Modal buttons cannot say 'Close' — use Cancel, Done, or a specific action";
        }
      : C
    : C;

/** Compile-time guard rejecting "Close" / "Close …" and popover "Dismiss" commands on popover buttons. */
export type NonPopoverCloseCommand<C extends Command> =
  C extends Command<infer Text>
    ? Lowercase<Text> extends
        | "close"
        | `close ${string}`
        | "dismiss"
        | `dismiss ${"popover" | "popup" | "panel" | "menu" | "overlay" | "card" | "dialog" | "sheet" | "tooltip" | "this"}`
      ? {
          readonly __aguaError: "Popover buttons cannot say 'Close' or 'Dismiss' — popovers dismiss via click-outside or Esc";
        }
      : C
    : C;

const isDev = Boolean(
  (typeof import.meta !== "undefined" &&
    (import.meta as { env?: { DEV?: boolean } }).env?.DEV) ||
    (typeof globalThis !== "undefined" &&
      (globalThis as { __DEV__?: boolean }).__DEV__),
);

function devAssert(condition: boolean, message: string): void {
  if (!condition && isDev) {
    throw new Error(`[agua/copy] ${message}`);
  }
}

function assertNoTrailingPeriod(value: string, slotName: string): void {
  devAssert(
    !value.trimEnd().endsWith("."),
    `${slotName} must not end with a trailing period: "${value}"`,
  );
}

function assertMaxLength(value: string, max: number, slotName: string): void {
  devAssert(
    value.length <= max,
    `${slotName} exceeds ${max} characters (${value.length}): "${value}"`,
  );
}

/**
 * Construct a validated Command.
 * - `command("Cancel")` → SyncCommand (cannot be put in a loading state)
 * - `command("Save", "Saving")` → AsyncCommand (carries its own progress substate)
 */
export function command<const T extends string>(text: T): SyncCommand<T>;
export function command<const T extends string>(
  text: T,
  progress: string,
): AsyncCommand<T>;
export function command(text: string, progress?: string): Command {
  const trimmed = text.trim();
  devAssert(trimmed.length > 0, "Command cannot be empty");
  assertNoTrailingPeriod(trimmed, "Command");
  assertMaxLength(trimmed, 36, "Command");

  if (progress !== undefined) {
    const cleanProgress = progress.trim().replace(/\.{3}$/, "…");
    devAssert(cleanProgress.length > 0, "Command progress cannot be empty");
    const normalized = cleanProgress.endsWith("…")
      ? cleanProgress
      : `${cleanProgress}…`;
    assertMaxLength(normalized, 40, "Command progress");
    return {
      kind: "async",
      label: trimmed,
      progress: normalized,
    } as AsyncCommand;
  }

  return {
    kind: "sync",
    label: trimmed,
  } as SyncCommand;
}

/** Construct a validated single-line Label (<= 96 chars, no trailing period). */
export function label(text: string): Label {
  const trimmed = text.trim();
  devAssert(trimmed.length > 0, "Label cannot be empty");
  assertNoTrailingPeriod(trimmed, "Label");
  assertMaxLength(trimmed, 96, "Label");
  return trimmed as Label;
}

/** Construct validated Prose (full sentences for descriptions & consequences). */
export function prose(text: string): Prose {
  const trimmed = text.trim();
  devAssert(trimmed.length > 0, "Prose cannot be empty");
  return trimmed as Prose;
}

/** Wrap raw runtime data ("$500", "0x71C9…", "Nov 18") without English copy checks. */
export function data(value: string | number): Data {
  return String(value) as Data;
}
