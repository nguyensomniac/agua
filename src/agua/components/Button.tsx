import { Button as BaseButton } from "@base-ui/react/button";
import { Tooltip } from "@base-ui/react/tooltip";
import type { MouseEventHandler, ReactElement } from "react";
import type { AsyncCommand, Command, Data, Label, SyncCommand } from "../copy/types";
import type {
  AguaButtonIntent,
  AguaButtonVariant,
  AguaControlSize,
} from "../tokens/types";

type ButtonSharedProps = {
  size?: AguaControlSize;
  variant?: AguaButtonVariant;
  intent?: AguaButtonIntent;
  disabled?: boolean;
  fullWidth?: boolean;
  type?: "button" | "submit" | "reset";
  onPress?: MouseEventHandler<HTMLButtonElement>;
};

export type SyncLabelButtonProps = ButtonSharedProps & {
  kind: "label";
  command: SyncCommand;
  /** Sync commands have no progress substate and cannot enter loading. */
  loading?: never;
  leadingIcon?: ReactElement;
  icon?: never;
  label?: never;
  children?: never;
};

export type AsyncLabelButtonProps = ButtonSharedProps & {
  kind: "label";
  command: AsyncCommand;
  loading?: boolean;
  leadingIcon?: ReactElement;
  icon?: never;
  label?: never;
  children?: never;
};

export type IconButtonProps = ButtonSharedProps & {
  kind: "icon";
  icon: ReactElement;
  /** Used for both aria-label and the automatic Base UI tooltip. */
  command: Command;
  loading?: boolean;
  leadingIcon?: never;
  label?: never;
  children?: never;
};

/** Selectable option button for tabs, filters, and preset values ("$500", "Gallery"). */
export type OptionButtonProps = ButtonSharedProps & {
  kind: "option";
  label: Label | Data;
  selected?: boolean;
  command?: never;
  loading?: never;
  leadingIcon?: ReactElement;
  icon?: never;
  children?: never;
};

export type ButtonProps =
  | SyncLabelButtonProps
  | AsyncLabelButtonProps
  | IconButtonProps
  | OptionButtonProps;

function SpinnerIcon() {
  return (
    <svg
      className="agua-spinner"
      viewBox="0 0 20 20"
      fill="none"
      aria-hidden="true"
    >
      <circle
        cx="10"
        cy="10"
        r="7.5"
        stroke="currentColor"
        strokeOpacity="0.24"
        strokeWidth="2"
      />
      <path
        d="M17.5 10a7.5 7.5 0 0 0-7.5-7.5"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function Button(props: ButtonProps) {
  const {
    kind,
    size = "md",
    intent = "neutral",
    disabled = false,
    fullWidth = false,
    type = "button",
    onPress,
  } = props;

  const isIconOnly = kind === "icon";
  const variant =
    props.variant ??
    (kind === "option" ? (props.selected ? "solid" : "glass") : "glass");
  const isLoading = props.loading === true;

  const iconContent = isLoading ? (
    <SpinnerIcon />
  ) : kind === "icon" ? (
    props.icon
  ) : (
    props.leadingIcon
  );

  const visibleLabel =
    kind === "option"
      ? props.label
      : kind === "label"
        ? isLoading && props.command.kind === "async"
          ? props.command.progress
          : props.command.label
        : null;

  const buttonNode = (
    <BaseButton
      type={type}
      className="agua-button"
      disabled={disabled || isLoading}
      focusableWhenDisabled={isLoading}
      aria-label={isIconOnly ? props.command.label : undefined}
      aria-pressed={kind === "option" ? props.selected : undefined}
      aria-busy={isLoading || undefined}
      data-size={size}
      data-variant={variant}
      data-intent={intent}
      data-icon-only={isIconOnly ? "true" : "false"}
      data-full-width={fullWidth ? "true" : "false"}
      onClick={onPress}
    >
      {iconContent ? (
        <span className="agua-button-icon" aria-hidden="true">
          {iconContent}
        </span>
      ) : null}
      {visibleLabel}
    </BaseButton>
  );

  if (!isIconOnly) {
    return buttonNode;
  }

  return (
    <Tooltip.Provider delay={260}>
      <Tooltip.Root>
        <Tooltip.Trigger render={buttonNode} />
        <Tooltip.Portal>
          <Tooltip.Positioner sideOffset={8}>
            <Tooltip.Popup className="agua-tooltip">
              {props.command.label}
            </Tooltip.Popup>
          </Tooltip.Positioner>
        </Tooltip.Portal>
      </Tooltip.Root>
    </Tooltip.Provider>
  );
}
