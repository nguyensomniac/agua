/**
 * Compile-time proof of Agua's 4-type UX copy system (Command, Label, Prose, Data)
 * and Uniswap lexicon v2 stress test.
 */
import type {
  ButtonProps,
  ConfirmModalProps,
  ListItemProps,
  ModalProps,
  PopoverProps,
} from "./index";
import { command, createLexicon, label, prose, slot } from "./index";

const demoLexicon = createLexicon({
  nouns: {
    workspace: { singular: "workspace", plural: "workspaces", article: "a", countable: true },
  },
  verbs: {
    delete: { base: "delete", gerund: "deleting", past: "deleted", danger: "destructive", objects: ["workspace"] },
    cancel: { base: "cancel", gerund: "canceling", past: "canceled", danger: "safe", objects: [] },
  },
});

// 1. Raw strings cannot enter Command slots
export const badRawStringButton: ButtonProps = {
  kind: "label",
  // @ts-expect-error raw string is not a Command
  command: "Click here",
};

// 2. Label ("Synced") cannot be put on a Command Button
export const badLabelOnCommandButton: ButtonProps = {
  kind: "label",
  // @ts-expect-error Label cannot be assigned to Command
  command: label("Synced"),
};

// 3. SyncCommand cannot enter a loading state (no progress substate)
// @ts-expect-error SyncCommand cannot take loading: true
export const badLoadingOnSyncCommand: ButtonProps = {
  kind: "label",
  command: command("Cancel"),
  loading: true,
};

// Valid: AsyncCommand takes loading cleanly (progress is bundled on the command)
export const validLoadingAsyncCommand: ButtonProps = {
  kind: "label",
  command: command("Save", "Saving"),
  loading: true,
};

// 4. className is not part of the public Button API
export const badClassNameEscape: ButtonProps = {
  kind: "label",
  command: command("Save"),
  // @ts-expect-error className is intentionally omitted from Agua's public API
  className: "bg-red-500 p-[13px]",
};

// 5. Status badge inside ListItem rejects Command ("Publish")
export const badCommandInBadge: ListItemProps = {
  kind: "static",
  title: label("Deploy status"),
  trailing: {
    kind: "badge",
    // @ts-expect-error Command cannot be placed in a Label | Data badge slot
    label: command("Publish"),
  },
};

// 5b. Check trailing slot supports curated badge/meta detail and rejects Command or arbitrary slots
export const validCheckListItem: ListItemProps = {
  kind: "action",
  title: label("Option A"),
  titleBadge: { label: label("Recommended") },
  selected: true,
  trailing: {
    kind: "check",
    intent: "positive",
    detail: { kind: "meta", text: label("Fast") },
  },
  onPress: () => {},
};

export const badCommandInTitleBadge: ListItemProps = {
  kind: "action",
  title: label("Option A"),
  titleBadge: {
    // @ts-expect-error Command cannot be placed in a ListItem titleBadge
    label: command("Publish"),
  },
  onPress: () => {},
};

export const badCheckDetailSlot: ListItemProps = {
  kind: "action",
  title: label("Option B"),
  trailing: {
    kind: "check",
    // @ts-expect-error check detail only allows badge or meta, not chevron
    detail: { kind: "chevron" },
  },
  onPress: () => {},
};

export const badCommandInCheckDetail: ListItemProps = {
  kind: "action",
  title: label("Option C"),
  trailing: {
    kind: "check",
    detail: {
      kind: "badge",
      // @ts-expect-error Command cannot be placed in a check detail badge
      label: command("Publish"),
    },
  },
  onPress: () => {},
};

// 6. Modal footer buttons cannot say "Close"
export const badCloseInModal: ModalProps<ReturnType<typeof command<"Close">>> = {
  open: true,
  onOpenChange: () => {},
  title: label("Details"),
  footer: {
    primary: {
      // @ts-expect-error Modal buttons cannot say "Close"
      command: command("Close"),
      onPress: () => {},
    },
  },
};

// 7. Destructive ConfirmModal cannot compile without consequence + reversibility
// @ts-expect-error destructive action requires consequence and reversibility
export const badDestructiveConfirm: ConfirmModalProps = {
  open: true,
  onOpenChange: () => {},
  onConfirm: () => {},
  action: demoLexicon.action("delete", "workspace"),
};

// Valid destructive confirm compiles cleanly
export const validDestructiveConfirm: ConfirmModalProps = {
  open: true,
  onOpenChange: () => {},
  onConfirm: () => {},
  action: demoLexicon.action("delete", "workspace"),
  consequence: prose("All docs and connected sources in this workspace will be permanently removed."),
  reversibility: "permanent",
};

// ============================================================================
// 8. Uniswap lexicon v2 stress test
// ============================================================================

declare const tokenSymbolBrand: unique symbol;
type TokenSymbol = string & { readonly [tokenSymbolBrand]: true };
const token = (sym: string) => sym as TokenSymbol;

declare const protocolVersionBrand: unique symbol;
type ProtocolVersion = string & { readonly [protocolVersionBrand]: true };
const version = (v: "v2" | "v3" | "v4") => v as ProtocolVersion;

export const uniswapLexicon = createLexicon({
  nouns: {
    wallet: { singular: "wallet", plural: "wallets", article: "a", countable: true },
    liquidity: { singular: "liquidity", countable: false },
    fees: { plural: "fees", pluralOnly: true },
    position: { singular: "position", plural: "positions", article: "a", countable: true },
  },
  verbs: {
    connect: { base: "connect", gerund: "connecting", past: "connected", danger: "safe", objects: ["wallet"] },
    add: { base: "add", gerund: "adding", past: "added", danger: "safe", objects: ["liquidity"] },
    remove: { base: "remove", gerund: "removing", past: "removed", danger: "destructive", objects: ["liquidity", "position"] },
    collect: { base: "collect", gerund: "collecting", past: "collected", danger: "safe", objects: ["fees"] },
    approve: {
      base: "approve",
      gerund: "approving",
      past: "approved",
      danger: "reversible",
      slots: { object: slot<TokenSymbol>() },
    },
    swap: {
      base: "swap",
      gerund: "swapping",
      past: "swapped",
      danger: "safe",
      preposition: "for",
      slots: { object: slot<TokenSymbol>(), target: slot<TokenSymbol>() },
    },
    migrate: {
      base: "migrate",
      gerund: "migrating",
      past: "migrated",
      danger: "reversible",
      preposition: "to",
      slots: { object: slot<ProtocolVersion>(), target: slot<ProtocolVersion>() },
    },
  },
});

export const uniConnectWallet = uniswapLexicon.action("connect", "wallet");
export const uniCollectFees = uniswapLexicon.action("collect", "fees");
export const uniSwapEthForUsdc = uniswapLexicon.action("swap", {
  object: token("ETH"),
  target: token("USDC"),
});
export const uniMigrateV3ToV4 = uniswapLexicon.action("migrate", {
  object: version("v3"),
  target: version("v4"),
});

// Selectional restrictions reject nonsense pairings at compile time
// @ts-expect-error cannot connect liquidity
export const badConnectLiquidity = uniswapLexicon.action("connect", "liquidity");
// @ts-expect-error cannot collect wallet
export const badCollectWallet = uniswapLexicon.action("collect", "wallet");
// @ts-expect-error cannot add fees
export const badAddFees = uniswapLexicon.action("add", "fees");

// Parameterized & prepositional slots reject wrong types or missing targets
// @ts-expect-error raw string is not a branded TokenSymbol
export const badSwapRawStrings = uniswapLexicon.action("swap", { object: "ETH", target: "USDC" });
// @ts-expect-error cannot pass ProtocolVersion into TokenSymbol slot
export const badSwapWrongSlot = uniswapLexicon.action("swap", { object: version("v3"), target: token("USDC") });
// @ts-expect-error swap requires both object and target
export const badSwapMissingTarget = uniswapLexicon.action("swap", { object: token("ETH") });
// @ts-expect-error approve takes a typed slot object, not a static noun key
export const badApproveStaticNoun = uniswapLexicon.action("approve", "wallet");

// ---------------------------------------------------------------------------
// Lexicon v2.1: NonCloseCommand preservation, optional article, participle, sync
// ---------------------------------------------------------------------------

const polishLexicon = createLexicon({
  nouns: {
    incident: { singular: "incident" },
    account: { singular: "account" },
    url: { singular: "URL" },
  },
  verbs: {
    close: { base: "close", gerund: "closing", past: "closed", danger: "reversible", objects: ["incident"] },
    freeze: { base: "freeze", gerund: "freezing", past: "froze", participle: "frozen", danger: "destructive", objects: ["account"] },
    copy: { base: "copy", past: "copied", danger: "safe", sync: true, objects: ["url"] },
  },
});

const closeIncident = polishLexicon.action("close", "incident");
const copyUrl = polishLexicon.action("copy", "url");
export const freezeAccount = polishLexicon.action("freeze", "account");

export const badCloseLexiconModal: ModalProps<typeof closeIncident> = {
  open: true,
  onOpenChange: () => {},
  title: label("Incident"),
  footer: {
    primary: {
      // @ts-expect-error lexicon "close" verb is caught by NonCloseCommand
      command: closeIncident,
      onPress: () => {},
    },
  },
};

// @ts-expect-error sync lexicon verb cannot enter loading state
export const badSyncLexiconLoading: ButtonProps = {
  kind: "label",
  command: copyUrl,
  loading: true,
};

// ---------------------------------------------------------------------------
// 9. Popover: no className, no children, no Close / Dismiss footer actions
// ---------------------------------------------------------------------------

const dummyTrigger = null as unknown as PopoverProps["trigger"];
const applyPopoverCmd = command("Apply");
const cancelPopoverCmd = command("Cancel");
const dismissAllCmd = command("Dismiss all");
const closePopoverCmd = command("Close");
const dismissCmd = command("Dismiss");
const dismissPopoverCmd = command("Dismiss popover");

export const validPopover: PopoverProps<
  typeof applyPopoverCmd,
  typeof cancelPopoverCmd
> = {
  trigger: dummyTrigger,
  title: label("Filters"),
  description: prose("Narrow items by source or status."),
  footer: {
    secondary: {
      command: cancelPopoverCmd,
      onPress: () => {},
    },
    primary: {
      command: applyPopoverCmd,
      intent: "accent",
      onPress: () => {},
    },
  },
};

// Domain action "Dismiss all" is allowed in a notifications popover
export const validPopoverDismissAll: PopoverProps<typeof dismissAllCmd> = {
  trigger: dummyTrigger,
  title: label("Notifications"),
  footer: {
    primary: {
      command: dismissAllCmd,
      onPress: () => {},
    },
  },
};

export const badCloseInPopover: PopoverProps<typeof closePopoverCmd> = {
  trigger: dummyTrigger,
  title: label("Details"),
  footer: {
    primary: {
      // @ts-expect-error Popover buttons cannot say "Close"
      command: closePopoverCmd,
      onPress: () => {},
    },
  },
};

export const badDismissInPopover: PopoverProps<typeof dismissCmd> = {
  trigger: dummyTrigger,
  title: label("Details"),
  footer: {
    primary: {
      // @ts-expect-error Popover buttons cannot say "Dismiss"
      command: dismissCmd,
      onPress: () => {},
    },
  },
};

export const badDismissPopoverAction: PopoverProps<typeof dismissPopoverCmd> = {
  trigger: dummyTrigger,
  title: label("Details"),
  footer: {
    primary: {
      // @ts-expect-error Popover buttons cannot say "Dismiss popover"
      command: dismissPopoverCmd,
      onPress: () => {},
    },
  },
};

export const badCloseLexiconPopover: PopoverProps<typeof closeIncident> = {
  trigger: dummyTrigger,
  title: label("Incident"),
  footer: {
    primary: {
      // @ts-expect-error lexicon "close" verb is caught by NonPopoverCloseCommand
      command: closeIncident,
      onPress: () => {},
    },
  },
};

export const badClassNameOnPopover: PopoverProps = {
  trigger: dummyTrigger,
  // @ts-expect-error className is intentionally omitted from Popover
  className: "p-4",
};

export const badRawStringTitleInPopover: PopoverProps = {
  trigger: dummyTrigger,
  // @ts-expect-error raw string is not a Label
  title: "Filters",
};
