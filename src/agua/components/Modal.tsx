import { Dialog } from "@base-ui/react/dialog";
import type { ReactNode } from "react";
import type { SynthesizedAction, VerbDanger } from "../copy/lexicon";
import {
  command,
  type AsyncCommand,
  type Command,
  type Label,
  type NonCloseCommand,
  type Prose,
  type SyncCommand,
} from "../copy/types";
import type { AguaButtonIntent, AguaModalSize } from "../tokens/types";
import { Button } from "./Button";

const DEFAULT_CANCEL_COMMAND = command("Cancel");

export type ModalFooterAction<C extends Command = Command> =
  [C] extends [AsyncCommand]
    ? {
        command: NonCloseCommand<C>;
        onPress: () => void;
        intent?: AguaButtonIntent;
        disabled?: boolean;
        loading?: boolean;
      }
    : {
        command: NonCloseCommand<C>;
        onPress: () => void;
        intent?: AguaButtonIntent;
        disabled?: boolean;
        loading?: never;
      };

export type ModalSecondaryAction<C extends Command = Command> = {
  command: NonCloseCommand<C>;
  onPress: () => void;
  disabled?: boolean;
};

export type ModalProps<
  P extends Command = Command,
  S extends Command = Command,
> = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  size?: AguaModalSize;
  title: Label;
  description?: Prose;
  body?: ReactNode;
  /** Enforces at most one primary and one secondary action, never saying "Close". */
  footer?: {
    primary: ModalFooterAction<P>;
    secondary?: ModalSecondaryAction<S>;
  };
};

export function Modal<
  P extends Command = Command,
  S extends Command = Command,
>({
  open,
  onOpenChange,
  size = "md",
  title,
  description,
  body,
  footer,
}: ModalProps<P, S>) {
  const primaryCmd = footer?.primary.command as Command | undefined;
  const secondaryCmd = footer?.secondary?.command as Command | undefined;

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Backdrop className="agua-modal-backdrop" />
        <Dialog.Popup className="agua-modal-popup" data-size={size}>
          <div className="agua-modal-header">
            <Dialog.Title className="agua-modal-title">{title}</Dialog.Title>
            {description ? (
              <Dialog.Description className="agua-modal-description">
                {description}
              </Dialog.Description>
            ) : null}
          </div>

          {body ? <div className="agua-modal-body">{body}</div> : null}

          {footer && primaryCmd ? (
            <div className="agua-modal-footer">
              {footer.secondary && secondaryCmd ? (
                secondaryCmd.kind === "async" ? (
                  <Button
                    kind="label"
                    variant="glass"
                    command={secondaryCmd}
                    disabled={footer.secondary.disabled ?? false}
                    onPress={footer.secondary.onPress}
                  />
                ) : (
                  <Button
                    kind="label"
                    variant="glass"
                    command={secondaryCmd}
                    disabled={footer.secondary.disabled ?? false}
                    onPress={footer.secondary.onPress}
                  />
                )
              ) : null}
              {primaryCmd.kind === "async" ? (
                <Button
                  kind="label"
                  variant="solid"
                  intent={footer.primary.intent ?? "neutral"}
                  command={primaryCmd}
                  loading={footer.primary.loading ?? false}
                  disabled={footer.primary.disabled ?? false}
                  onPress={footer.primary.onPress}
                />
              ) : (
                <Button
                  kind="label"
                  variant="solid"
                  intent={footer.primary.intent ?? "neutral"}
                  command={primaryCmd}
                  disabled={footer.primary.disabled ?? false}
                  onPress={footer.primary.onPress}
                />
              )}
            </div>
          ) : null}
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

type ConfirmModalBase = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void | Promise<void>;
  cancelCommand?: SyncCommand;
  pending?: boolean;
};

type DestructiveConfirmModalProps = ConfirmModalBase & {
  action: SynthesizedAction<"destructive">;
  /** Required by the type system whenever action.danger === "destructive". */
  consequence: Prose;
  reversibility: "permanent" | "undoable";
};

type NonDestructiveConfirmModalProps = ConfirmModalBase & {
  action: SynthesizedAction<Exclude<VerbDanger, "destructive">>;
  consequence?: Prose;
  reversibility?: never;
};

export type ConfirmModalProps =
  | DestructiveConfirmModalProps
  | NonDestructiveConfirmModalProps;

/**
 * Lexicon-driven confirmation dialog.
 *
 * Derives its title, confirm CTA, pending label, and button intent directly
 * from a `SynthesizedAction`. Destructive actions require `consequence` + `reversibility`.
 */
export function ConfirmModal(props: ConfirmModalProps) {
  const {
    open,
    onOpenChange,
    action,
    onConfirm,
    cancelCommand = DEFAULT_CANCEL_COMMAND,
    pending = false,
  } = props;

  const isDestructive = action.danger === "destructive";
  const primaryIntent: AguaButtonIntent = isDestructive ? "destructive" : "neutral";

  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      size="sm"
      title={action.question}
      {...(isDestructive
        ? {
            body: (
              <div className="agua-modal-consequence" role="note">
                {props.consequence}
              </div>
            ),
          }
        : props.consequence
          ? { description: props.consequence }
          : {})}
      footer={{
        secondary: {
          command: cancelCommand,
          disabled: pending,
          onPress: () => onOpenChange(false),
        },
        primary: {
          command: action,
          loading: pending,
          intent: primaryIntent,
          onPress: () => void onConfirm(),
        },
      }}
    />
  );
}
