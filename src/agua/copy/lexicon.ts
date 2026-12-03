import {
  command,
  label,
  type AsyncCommand,
  type Label,
} from "./types";

export type VerbDanger = "safe" | "reversible" | "destructive";

export type NounEntry =
  | {
      readonly singular: string;
      readonly plural: string;
      readonly article: "a" | "an";
      readonly countable: true;
    }
  | {
      readonly singular: string;
      readonly countable: false;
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

type VerbBase = {
  readonly base: string;
  readonly gerund: string;
  readonly past: string;
  readonly danger: VerbDanger;
};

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
 * A synthesized domain action IS an AsyncCommand (with `label` + `progress`),
 * plus its derived `question`, `completed`, `failed`, and `danger` level.
 */
export type SynthesizedAction<Danger extends VerbDanger = VerbDanger> =
  AsyncCommand & {
    readonly danger: Danger;
    readonly question: Label;
    readonly completed: Label;
    readonly failed: Label;
  };

function capitalize(input: string): string {
  return input.length === 0 ? input : input[0]!.toUpperCase() + input.slice(1);
}

function nounSurface(noun: NounEntry): string {
  return "pluralOnly" in noun ? noun.plural : noun.singular;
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

function makeAction<Danger extends VerbDanger>(
  danger: Danger,
  cmd: AsyncCommand,
  questionText: string,
  completedText: string,
  failedText: string,
): SynthesizedAction<Danger> {
  return {
    ...cmd,
    danger,
    question: label(questionText),
    completed: label(completedText),
    failed: label(failedText),
  };
}

/**
 * Declare a closed English domain lexicon with:
 * 1. Selectional restrictions (`objects: [...]`) so verbs only pair with valid nouns.
 * 2. Parameterized & prepositional slots (`slots` + `preposition`) for typed runtime
 *    entities like `Swap ETH for USDC` or `Approve USDC`.
 * 3. Countable, uncountable, and plural-only (`fees`) nouns.
 */
export function createLexicon<
  const Nouns extends Record<string, NounEntry>,
  const Verbs extends Record<string, VerbEntry<keyof Nouns & string>>,
>(config: { readonly nouns: Nouns; readonly verbs: Verbs }) {
  type VerbKey = keyof Verbs & string;

  function action<V extends VerbKey>(
    verbKey: V,
    ...args: ActionArgs<Verbs[V]>
  ): SynthesizedAction<Verbs[V]["danger"]> {
    const verb = config.verbs[verbKey]!;
    const arg = args[0];

    // Parameterized / prepositional verb
    if (arg && typeof arg === "object") {
      const params = arg as { object: string; target?: string };
      if ("preposition" in verb && verb.preposition && params.target !== undefined) {
        const phrase = `${params.object} ${verb.preposition} ${params.target}`;
        return makeAction(
          verb.danger,
          command(`${capitalize(verb.base)} ${phrase}`, `${capitalize(verb.gerund)} ${phrase}`),
          `${capitalize(verb.base)} ${phrase}?`,
          `${capitalize(verb.past)} ${phrase}`,
          `Couldn’t ${verb.base} ${phrase}`,
        );
      }

      return makeAction(
        verb.danger,
        command(`${capitalize(verb.base)} ${params.object}`, `${capitalize(verb.gerund)} ${params.object}`),
        `${capitalize(verb.base)} ${params.object}?`,
        `${capitalize(verb.past)} ${params.object}`,
        `Couldn’t ${verb.base} ${params.object}`,
      );
    }

    // Selectionally restricted noun verb
    if (typeof arg === "string") {
      const noun = config.nouns[arg]!;
      const surface = nounSurface(noun);
      return makeAction(
        verb.danger,
        command(`${capitalize(verb.base)} ${surface}`, `${capitalize(verb.gerund)} ${surface}`),
        `${capitalize(verb.base)} ${surface}?`,
        `${capitalize(surface)} ${verb.past}`,
        `Couldn’t ${verb.base} ${surface}`,
      );
    }

    // Intransitive verb
    return makeAction(
      verb.danger,
      command(capitalize(verb.base), capitalize(verb.gerund)),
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
