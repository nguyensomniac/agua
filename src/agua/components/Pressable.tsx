import { Button as BaseButton } from "@base-ui/react/button";
import type { MouseEventHandler, ReactNode } from "react";
import type { Label } from "../copy/types";

export type PressableProps = {
  onPress: MouseEventHandler<HTMLButtonElement>;
  "aria-label"?: Label;
  disabled?: boolean;
  pressFeedback?: "default" | "subtle" | "none";
  fullWidth?: boolean;
  children: ReactNode;
};

/**
 * Unstyled interactive hit-target with Agua's `cursor: default`,
 * focus-visible ring, and tactile press feedback baked in.
 * Replaces raw `<button>` elements on custom cards, tiles, and rows.
 */
export function Pressable({
  onPress,
  "aria-label": ariaLabel,
  disabled = false,
  pressFeedback = "subtle",
  fullWidth = false,
  children,
}: PressableProps) {
  return (
    <BaseButton
      type="button"
      className="agua-pressable"
      aria-label={ariaLabel}
      disabled={disabled}
      data-feedback={pressFeedback}
      data-full-width={fullWidth ? "true" : "false"}
      onClick={onPress}
    >
      {children}
    </BaseButton>
  );
}
