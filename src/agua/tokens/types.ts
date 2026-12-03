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

export const AGUA_LIST_SURFACES = ["glass", "plain"] as const;
export type AguaListSurface = (typeof AGUA_LIST_SURFACES)[number];

export const AGUA_SPACES = ["xs", "sm", "md", "lg", "xl"] as const;
export type AguaSpace = (typeof AGUA_SPACES)[number];
