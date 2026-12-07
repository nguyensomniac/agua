import { Button as BaseButton } from "@base-ui/react/button";
import { Tooltip } from "@base-ui/react/tooltip";
import {
  useEffect,
  useLayoutEffect,
  useRef,
  type MouseEventHandler,
  type ReactElement,
  type ReactNode,
} from "react";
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
  trailing?: ReactNode;
  icon?: never;
  label?: never;
  children?: never;
};

export type AsyncLabelButtonProps = ButtonSharedProps & {
  kind: "label";
  command: AsyncCommand;
  loading?: boolean;
  leadingIcon?: ReactElement;
  trailing?: ReactNode;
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
  trailing?: never;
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
  trailing?: ReactNode;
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
    ...rest
  } = props;

  // Forward runtime trigger props injected by Base UI triggers (e.g. Popover.Trigger render={<Button />})
  // without exposing DOM/className escape hatches on public ButtonProps.
  const {
    variant: _variant,
    command: _command,
    loading: _loading,
    leadingIcon: _leadingIcon,
    trailing: _trailing,
    icon: _icon,
    label: _label,
    selected: _selected,
    children: _children,
    className: _ignoredClassName,
    onClick: triggerOnClick,
    ...triggerProps
  } = rest as Record<string, unknown> & {
    onClick?: MouseEventHandler<HTMLButtonElement>;
  };

  const isIconOnly = kind === "icon";
  const asyncCommand =
    kind === "label" && props.command.kind === "async" ? props.command : null;
  const isAsyncLabel = asyncCommand !== null;
  const variant =
    props.variant ??
    (kind === "option" ? (props.selected ? "solid" : "glass") : "glass");
  const isLoading = props.loading === true;

  const trackRef = useRef<HTMLSpanElement | null>(null);
  const idleRef = useRef<HTMLSpanElement | null>(null);
  const loadingRef = useRef<HTMLSpanElement | null>(null);

  const idleLabel = kind === "label" ? props.command.label : undefined;
  const progressLabel = asyncCommand?.progress;

  useLayoutEffect(() => {
    const track = trackRef.current;
    if (!isAsyncLabel || !track) return;
    if (fullWidth) {
      track.style.width = "";
      return;
    }
    const activeEl = isLoading ? loadingRef.current : idleRef.current;
    if (!activeEl) return;

    const nextWidth = activeEl.offsetWidth;
    if (nextWidth > 0) {
      track.style.width = `${nextWidth}px`;
    }
    if (track.dataset.ready !== "true") {
      const frame = requestAnimationFrame(() => {
        track.dataset.ready = "true";
      });
      return () => cancelAnimationFrame(frame);
    }
  }, [isAsyncLabel, fullWidth, isLoading, idleLabel, progressLabel, size]);

  useEffect(() => {
    if (!isAsyncLabel || fullWidth || typeof ResizeObserver === "undefined") {
      return;
    }
    const track = trackRef.current;
    const activeEl = isLoading ? loadingRef.current : idleRef.current;
    if (!track || !activeEl) return;

    const ro = new ResizeObserver(() => {
      const nextWidth = activeEl.offsetWidth;
      if (nextWidth > 0) {
        track.style.width = `${nextWidth}px`;
      }
    });
    ro.observe(activeEl);
    return () => ro.disconnect();
  }, [isAsyncLabel, fullWidth, isLoading]);

  const content = asyncCommand ? (
    <span ref={trackRef} className="agua-button-track">
      <span
        ref={idleRef}
        className="agua-button-layer"
        data-active={!isLoading ? "true" : "false"}
        aria-hidden={isLoading}
      >
        {props.leadingIcon ? (
          <span className="agua-button-icon" aria-hidden="true">
            {props.leadingIcon}
          </span>
        ) : null}
        {asyncCommand.label}
        {props.trailing ? (
          <span className="agua-button-trailing">{props.trailing}</span>
        ) : null}
      </span>
      <span
        ref={loadingRef}
        className="agua-button-layer"
        data-active={isLoading ? "true" : "false"}
        aria-hidden={!isLoading}
      >
        <span className="agua-button-icon" aria-hidden="true">
          <SpinnerIcon />
        </span>
        {asyncCommand.progress}
      </span>
    </span>
  ) : isIconOnly ? (
    <span className="agua-button-track" data-icon-track="true">
      <span
        className="agua-button-layer"
        data-active={!isLoading ? "true" : "false"}
        aria-hidden={isLoading}
      >
        <span className="agua-button-icon" aria-hidden="true">
          {props.icon}
        </span>
      </span>
      <span
        className="agua-button-layer"
        data-active={isLoading ? "true" : "false"}
        aria-hidden={!isLoading}
      >
        <span className="agua-button-icon" aria-hidden="true">
          <SpinnerIcon />
        </span>
      </span>
    </span>
  ) : (
    <>
      {props.leadingIcon ? (
        <span className="agua-button-icon" aria-hidden="true">
          {props.leadingIcon}
        </span>
      ) : null}
      {kind === "option" ? props.label : props.command.label}
      {props.trailing ? (
        <span className="agua-button-trailing">{props.trailing}</span>
      ) : null}
    </>
  );

  const buttonNode = (
    <BaseButton
      {...triggerProps}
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
      data-loading={isLoading ? "true" : "false"}
      onClick={(event) => {
        triggerOnClick?.(event);
        onPress?.(event);
      }}
    >
      {content}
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
