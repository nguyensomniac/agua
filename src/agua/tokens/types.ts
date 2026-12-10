export const AGUA_CONTROL_SIZES = ["sm", "md", "lg"] as const;
export type AguaControlSize = (typeof AGUA_CONTROL_SIZES)[number];

export const AGUA_INTENTS = [
  "neutral",
  "accent",
  "positive",
  "warning",
  "destructive",
] as const;
export type AguaIntent = (typeof AGUA_INTENTS)[number];

export const AGUA_BUTTON_VARIANTS = ["glass", "solid", "ghost"] as const;
export type AguaButtonVariant = (typeof AGUA_BUTTON_VARIANTS)[number];

export const AGUA_BUTTON_INTENTS = [
  "neutral",
  "accent",
  "positive",
  "destructive",
] as const;
export type AguaButtonIntent = (typeof AGUA_BUTTON_INTENTS)[number];

export const AGUA_MODAL_SIZES = ["sm", "md", "lg"] as const;
export type AguaModalSize = (typeof AGUA_MODAL_SIZES)[number];

export const AGUA_POPOVER_SIZES = ["sm", "md", "lg"] as const;
export type AguaPopoverSize = (typeof AGUA_POPOVER_SIZES)[number];

export const AGUA_POPOVER_SIDES = ["top", "bottom", "left", "right"] as const;
export type AguaPopoverSide = (typeof AGUA_POPOVER_SIDES)[number];

export const AGUA_POPOVER_ALIGNS = ["start", "center", "end"] as const;
export type AguaPopoverAlign = (typeof AGUA_POPOVER_ALIGNS)[number];

export const AGUA_POPOVER_PADDINGS = ["default", "compact"] as const;
export type AguaPopoverPadding = (typeof AGUA_POPOVER_PADDINGS)[number];

export const AGUA_LIST_SURFACES = ["glass", "plain"] as const;
export type AguaListSurface = (typeof AGUA_LIST_SURFACES)[number];

export const AGUA_SPACES = ["xs", "sm", "md", "lg", "xl"] as const;
export type AguaSpace = (typeof AGUA_SPACES)[number];

/** Strict 4px spacing grid steps (0px – 32px) backed by `--agua-space-*` CSS variables. */
export const AGUA_SPACE_STEPS = [0, 1, 2, 3, 4, 5, 6, 7, 8] as const;
export type AguaSpaceStep = (typeof AGUA_SPACE_STEPS)[number];

export const AGUA_SPACE_PX = {
  0: 0,
  1: 4,
  2: 8,
  3: 12,
  4: 16,
  5: 20,
  6: 24,
  7: 28,
  8: 32,
} as const satisfies Record<AguaSpaceStep, number>;

export type AguaSpacePx = (typeof AGUA_SPACE_PX)[AguaSpaceStep];

export const AGUA_SPACE_VAR = {
  0: "var(--agua-space-0)",
  1: "var(--agua-space-1)",
  2: "var(--agua-space-2)",
  3: "var(--agua-space-3)",
  4: "var(--agua-space-4)",
  5: "var(--agua-space-5)",
  6: "var(--agua-space-6)",
  7: "var(--agua-space-7)",
  8: "var(--agua-space-8)",
} as const satisfies Record<AguaSpaceStep, string>;

/** 6-step type ramp on a 16px base with a 12px floor, backed by `--agua-text-*` CSS variables. */
export const AGUA_TYPE_STEPS = ["xs", "sm", "md", "lg", "xl", "2xl"] as const;
export type AguaTypeStep = (typeof AGUA_TYPE_STEPS)[number];

export const AGUA_TYPE_PX = {
  xs: 12,
  sm: 14,
  md: 16,
  lg: 20,
  xl: 24,
  "2xl": 32,
} as const satisfies Record<AguaTypeStep, number>;

export type AguaTypePx = (typeof AGUA_TYPE_PX)[AguaTypeStep];

export const AGUA_TYPE_VAR = {
  xs: "var(--agua-text-xs)",
  sm: "var(--agua-text-sm)",
  md: "var(--agua-text-md)",
  lg: "var(--agua-text-lg)",
  xl: "var(--agua-text-xl)",
  "2xl": "var(--agua-text-2xl)",
} as const satisfies Record<AguaTypeStep, string>;

/** Lush multi-stop ambient elevation scale backed by `--agua-shadow-*` CSS variables. */
export const AGUA_SHADOWS = ["none", "sm", "md", "lg"] as const;
export type AguaShadow = (typeof AGUA_SHADOWS)[number];

export const AGUA_SHADOW_VAR = {
  none: "var(--agua-shadow-none)",
  sm: "var(--agua-shadow-sm)",
  md: "var(--agua-shadow-md)",
  lg: "var(--agua-shadow-lg)",
} as const satisfies Record<AguaShadow, string>;
