import { Switch as BaseSwitch } from "@base-ui/react/switch";
import type { Label } from "../copy/types";

export type SwitchProps = {
  label: Label;
  description?: Label | undefined;
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
};

export function Switch({
  label,
  description,
  checked,
  onChange,
  disabled = false,
}: SwitchProps) {
  return (
    <label className="agua-switch-row" data-disabled={disabled ? "true" : "false"}>
      <span className="agua-switch-copy">
        <span className="agua-switch-label">{label}</span>
        {description ? (
          <span className="agua-switch-description">{description}</span>
        ) : null}
      </span>
      <BaseSwitch.Root
        className="agua-switch"
        checked={checked}
        onCheckedChange={onChange}
        disabled={disabled}
      >
        <BaseSwitch.Thumb className="agua-switch-thumb" />
      </BaseSwitch.Root>
    </label>
  );
}
