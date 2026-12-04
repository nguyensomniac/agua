import {
  command,
  label,
  type AsyncCommand,
  type Command,
  type Label,
  type SyncCommand,
} from "./types";

export type VerbDanger = "safe" | "reversible" | "destructive";

export type NounEntry =
  | {
      readonly singular: string;
      readonly plural?: string;
      readonly article?: "a" | "an";
      readonly countable?: boolean;
      readonly pluralOnly?: false;
    }
  | {
      readonly plural: string;
      readonly pluralOnly: true;
    };

/** Phantom runtime-slot marker for parameterized verbs (e.g. `slot<TokenSymbol>()`). */
export type SlotType<T extends string = string> = {
  readonly __slotBrand: T;
};

export function slot<T extends string>(): SlotType<T> {
  return {} as SlotType<T>;
}

type AsyncVerbCore = {
  readonly base: string;
  readonly gerund: string;
  readonly past: string;
  /** Optional past participle for passive noun completions (e.g. past: "froze", participle: "frozen"). */
  readonly participle?: string;
  readonly danger: VerbDanger;
  readonly sync?: false;
};

type SyncVerbCore = {
  readonly base: string;
  readonly past: string;
  /** Optional past participle for passive noun completions (e.g. past: "copied"). */
  readonly participle?: string;
  readonly danger: VerbDanger;
  /** Instant action: synthesizes a SyncCommand (no fake progress spinner, rejects `loading`). */
  readonly sync: true;
  readonly gerund?: never;
};

type VerbBase = AsyncVerbCore | SyncVerbCore;

/** Intransitive verb: takes no object (e.g. "Cancel", "Deposit"). */
export type IntransitiveVerbEntry = VerbBase & {
  readonly objects: readonly [];
  readonly slots?: never;
  readonly preposition?: never;
};

/** Selectionally restricted transitive verb: only accepts listed NounKeys. */
export type NounVerbEntry<NounKey extends string = string> = VerbBase & {
  readonly objects: readonly [NounKey, ...NounKey[]];
  readonly slots?: never;
  readonly preposition?: never;
};

/** Unary parameterized verb: takes a typed runtime object (e.g. "Approve USDC"). */
export type UnarySlotVerbEntry<Obj extends string = string> = VerbBase & {
  readonly objects?: never;
  readonly preposition?: never;
  readonly slots: {
    readonly object: SlotType<Obj>;
  };
};

/** Ditransitive prepositional verb: takes typed object + target (e.g. "Swap ETH for USDC"). */
export type DitransitiveSlotVerbEntry<
  Obj extends string = string,
  Target extends string = string,
> = VerbBase & {
  readonly objects?: never;
  readonly preposition: string;
  readonly slots: {
    readonly object: SlotType<Obj>;
    readonly target: SlotType<Target>;
  };
};

export type VerbEntry<NounKey extends string = string> =
  | IntransitiveVerbEntry
  | NounVerbEntry<NounKey>
  | UnarySlotVerbEntry<any>
  | DitransitiveSlotVerbEntry<any, any>;

/**
 * A synthesized domain action IS a Command (`AsyncCommand` by default, or `SyncCommand`
 * when `sync: true`), plus its derived `question`, `completed`, `failed`, and `danger` level.
 */
export type SynthesizedAction<
  Danger extends VerbDanger = VerbDanger,
  LabelText extends string = string,
  Mode extends "async" | "sync" = "async",
> = (Mode extends "sync" ? SyncCommand<LabelText> : AsyncCommand<LabelText>) & {
  readonly danger: Danger;
  readonly question: Label;
  readonly completed: Label;
  readonly failed: Label;
};

function capitalize(input: string): string {
  if (input.length === 0) return input;
  // Preserve brand / camelCase identifiers like "iOS device", "macOS", "eBay"
  if (/^[a-z][A-Z]/.test(input)) return input;
  return input[0]!.toUpperCase() + input.slice(1);
}

function nounSurface(noun: NounEntry): string {
  return "pluralOnly" in noun && noun.pluralOnly ? noun.plural : noun.singular;
}

type SlotArgs<V> = V extends {
  readonly preposition: string;
  readonly slots: {
    readonly object: SlotType<infer Obj>;
    readonly target: SlotType<infer Target>;
  };
}
  ? { readonly object: Obj; readonly target: Target }
  : V extends {
        readonly slots: { readonly object: SlotType<infer Obj> };
      }
    ? { readonly object: Obj }
    : never;

type AllowedObjects<V> = V extends { readonly objects: readonly (infer O)[] }
  ? O & string
  : never;

type ActionArgs<V> = V extends { readonly objects: readonly [] }
  ? []
  : V extends { readonly objects: readonly [string, ...string[]] }
    ? [nounKey: AllowedObjects<V>]
    : V extends { readonly slots: object }
      ? [params: SlotArgs<V>]
      : never;

type ActionLabel<V extends { readonly base: string }> =
  V extends { readonly objects: readonly [] }
    ? Capitalize<V["base"]>
    : `${Capitalize<V["base"]>} ${string}`;

type ActionMode<V> = V extends { readonly sync: true } ? "sync" : "async";

function makeCommand(verb: VerbBase, labelText: string, gerundSuffix?: string): Command {
  if (verb.sync) {
    return command(labelText);
  }
  const progressText = gerundSuffix
    ? `${capitalize(verb.gerund)} ${gerundSuffix}`
    : capitalize(verb.gerund);
  return command(labelText, progressText);
}

function makeAction<
  Danger extends VerbDanger,
  LabelText extends string,
  Mode extends "async" | "sync",
>(
  danger: Danger,
  cmd: Command,
  questionText: string,
  completedText: string,
  failedText: string,
): SynthesizedAction<Danger, LabelText, Mode> {
  return {
    ...cmd,
    danger,
    question: label(questionText),
    completed: label(completedText),
    failed: label(failedText),
  } as unknown as SynthesizedAction<Danger, LabelText, Mode>;
}

/**
 * Declare a closed English domain lexicon with:
 * 1. Selectional restrictions (`objects: [...]`) so verbs only pair with valid nouns.
 * 2. Parameterized & prepositional slots (`slots` + `preposition`) for typed runtime
 *    entities like `Swap ETH for USDC` or `Approve USDC`.
 * 3. Optional `participle` for irregular passive completions (`froze` / `frozen`) and
 *    `sync: true` for instant actions without fake progress spinners.
 * 4. Literal verb-prefix preservation so `NonCloseCommand` still blocks `"Close …"` in modals.
 */
export function createLexicon<
  const Nouns extends Record<string, NounEntry>,
  const Verbs extends Record<string, VerbEntry<keyof Nouns & string>>,
>(config: { readonly nouns: Nouns; readonly verbs: Verbs }) {
  type VerbKey = keyof Verbs & string;

  function action<V extends VerbKey>(
    verbKey: V,
    ...args: ActionArgs<Verbs[V]>
  ): SynthesizedAction<
    Verbs[V]["danger"],
    ActionLabel<Verbs[V]>,
    ActionMode<Verbs[V]>
  > {
    const verb = config.verbs[verbKey]!;
    const arg = args[0];

    // Parameterized / prepositional verb
    if (arg && typeof arg === "object") {
      const params = arg as { object: string; target?: string };
      if ("preposition" in verb && verb.preposition && params.target !== undefined) {
        const phrase = `${params.object} ${verb.preposition} ${params.target}`;
        return makeAction(
          verb.danger,
          makeCommand(verb, `${capitalize(verb.base)} ${phrase}`, phrase),
          `${capitalize(verb.base)} ${phrase}?`,
          `${capitalize(verb.past)} ${phrase}`,
          `Couldn’t ${verb.base} ${phrase}`,
        );
      }

      return makeAction(
        verb.danger,
        makeCommand(verb, `${capitalize(verb.base)} ${params.object}`, params.object),
        `${capitalize(verb.base)} ${params.object}?`,
        `${capitalize(verb.past)} ${params.object}`,
        `Couldn’t ${verb.base} ${params.object}`,
      );
    }

    // Selectionally restricted noun verb
    if (typeof arg === "string") {
      const noun = config.nouns[arg]!;
      const surface = nounSurface(noun);
      const passivePast = verb.participle ?? verb.past;
      return makeAction(
        verb.danger,
        makeCommand(verb, `${capitalize(verb.base)} ${surface}`, surface),
        `${capitalize(verb.base)} ${surface}?`,
        `${capitalize(surface)} ${passivePast}`,
        `Couldn’t ${verb.base} ${surface}`,
      );
    }

    // Intransitive verb
    return makeAction(
      verb.danger,
      makeCommand(verb, capitalize(verb.base)),
      `${capitalize(verb.base)}?`,
      capitalize(verb.past),
      `Couldn’t ${verb.base}`,
    );
  }

  return {
    nouns: config.nouns,
    verbs: config.verbs,
    action,
  };
}
