import { Popover as BasePopover } from "@base-ui/react/popover";
import { useRef, type ReactElement, type ReactNode } from "react";
import type {
  AsyncCommand,
  Command,
  Label,
  NonPopoverCloseCommand,
  Prose,
} from "../copy/types";
import {
  AGUA_SPACE_PX,
  type AguaButtonIntent,
  type AguaPopoverAlign,
  type AguaPopoverPadding,
  type AguaPopoverSide,
  type AguaPopoverSize,
  type AguaSpaceStep,
} from "../tokens/types";
import { Button } from "./Button";

export type PopoverFooterAction<C extends Command = Command> =
  [C] extends [AsyncCommand]
    ? {
        command: NonPopoverCloseCommand<C>;
        onPress: () => void;
        intent?: AguaButtonIntent;
        disabled?: boolean;
        loading?: boolean;
      }
    : {
        command: NonPopoverCloseCommand<C>;
        onPress: () => void;
        intent?: AguaButtonIntent;
        disabled?: boolean;
        loading?: never;
      };

export type PopoverSecondaryAction<C extends Command = Command> = {
  command: NonPopoverCloseCommand<C>;
  onPress: () => void;
  disabled?: boolean;
};

export type PopoverProps<
  P extends Command = Command,
  S extends Command = Command,
> = {
  /** Agua Button or Pressable that opens and anchors the popover. */
  trigger: ReactElement;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  size?: AguaPopoverSize;
  side?: AguaPopoverSide;
  align?: AguaPopoverAlign;
  /** Gap between trigger and popover on Agua's 4px spacing grid (default: 2 -> 8px). */
  sideOffset?: AguaSpaceStep;
  padding?: AguaPopoverPadding;
  title?: Label;
  description?: Prose;
  body?: ReactNode;
  /** Enforces at most one primary and one secondary action, never saying "Close" or "Dismiss". */
  footer?: {
    primary: PopoverFooterAction<P>;
    secondary?: PopoverSecondaryAction<S>;
  };
  children?: never;
};

/**
 * Anchored floating surface built on Base UI Popover.
 *
 * Intentionally omits any close-button slot and never renders `Popover.Close`:
 * popovers dismiss via click-outside or `Esc`.
 */
export function Popover<
  P extends Command = Command,
  S extends Command = Command,
>({
  trigger,
  open,
  defaultOpen,
  onOpenChange,
  size = "md",
  side = "bottom",
  align = "center",
  sideOffset = 2,
  padding = "default",
  title,
  description,
  body,
  footer,
}: PopoverProps<P, S>) {
  // Freeze the last open snapshot in controlled mode so callers can clear state
  // on close without collapsing or flashing the popover mid-exit transition.
  const snapshotRef = useRef({ size, padding, title, description, body, footer });
  if (open !== false) {
    snapshotRef.current = { size, padding, title, description, body, footer };
  }
  const active =
    open === false
      ? snapshotRef.current
      : { size, padding, title, description, body, footer };

  const primaryCmd = active.footer?.primary.command as Command | undefined;
  const secondaryCmd = active.footer?.secondary?.command as Command | undefined;
  const hasHeader = Boolean(active.title || active.description);

  return (
    <BasePopover.Root
      {...(open !== undefined ? { open } : {})}
      {...(defaultOpen !== undefined ? { defaultOpen } : {})}
      onOpenChange={(nextOpen) => onOpenChange?.(nextOpen)}
    >
      <BasePopover.Trigger render={trigger} />
      <BasePopover.Portal>
        <BasePopover.Positioner
          className="agua-popover-positioner"
          side={side}
          align={align}
          sideOffset={AGUA_SPACE_PX[sideOffset]}
          collisionPadding={16}
        >
          <BasePopover.Popup
            className="agua-popover-popup"
            data-size={active.size}
            data-padding={active.padding}
          >
            {hasHeader ? (
              <div className="agua-popover-header">
                {active.title ? (
                  <BasePopover.Title className="agua-popover-title">
                    {active.title}
                  </BasePopover.Title>
                ) : null}
                {active.description ? (
                  <BasePopover.Description className="agua-popover-description">
                    {active.description}
                  </BasePopover.Description>
                ) : null}
              </div>
            ) : null}

            {active.body ? (
              <div className="agua-popover-body">{active.body}</div>
            ) : null}

            {active.footer && primaryCmd ? (
              <div className="agua-popover-footer">
                {active.footer.secondary && secondaryCmd ? (
                  secondaryCmd.kind === "async" ? (
                    <Button
                      kind="label"
                      size="sm"
                      variant="glass"
                      command={secondaryCmd}
                      disabled={active.footer.secondary.disabled ?? false}
                      onPress={active.footer.secondary.onPress}
                    />
                  ) : (
                    <Button
                      kind="label"
                      size="sm"
                      variant="glass"
                      command={secondaryCmd}
                      disabled={active.footer.secondary.disabled ?? false}
                      onPress={active.footer.secondary.onPress}
                    />
                  )
                ) : null}
                {primaryCmd.kind === "async" ? (
                  <Button
                    kind="label"
                    size="sm"
                    variant="solid"
                    intent={active.footer.primary.intent ?? "neutral"}
                    command={primaryCmd}
                    loading={active.footer.primary.loading ?? false}
                    disabled={active.footer.primary.disabled ?? false}
                    onPress={active.footer.primary.onPress}
                  />
                ) : (
                  <Button
                    kind="label"
                    size="sm"
                    variant="solid"
                    intent={active.footer.primary.intent ?? "neutral"}
                    command={primaryCmd}
                    disabled={active.footer.primary.disabled ?? false}
                    onPress={active.footer.primary.onPress}
                  />
                )}
              </div>
            ) : null}
          </BasePopover.Popup>
        </BasePopover.Positioner>
      </BasePopover.Portal>
    </BasePopover.Root>
  );
}
