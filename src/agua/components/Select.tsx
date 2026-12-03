import { Field } from "@base-ui/react/field";
import { Select as BaseSelect } from "@base-ui/react/select";
import type { Data, Label } from "../copy/types";

export type SelectOption<T extends string = string> = {
  readonly value: T;
  readonly label: Label | Data;
  readonly description?: Label;
  readonly disabled?: boolean;
};

export type SelectProps<T extends string = string> = {
  label: Label;
  value: T;
  onChange: (value: T) => void;
  options: readonly SelectOption<T>[];
  hint?: Label | undefined;
  error?: Label | undefined;
  disabled?: boolean;
};

function ChevronDownIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <path
        d="M5.5 7.75L10 12.25L14.5 7.75"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true">
      <circle cx="9" cy="9" r="9" fill="currentColor" />
      <path
        d="M5.5 9.25L7.85 11.6L12.5 6.6"
        stroke="var(--agua-surface-modal)"
        strokeWidth="1.85"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function Select<T extends string>({
  label,
  value,
  onChange,
  options,
  hint,
  error,
  disabled = false,
}: SelectProps<T>) {
  const isInvalid = Boolean(error);
  const selectedOption = options.find((opt) => opt.value === value);

  return (
    <Field.Root className="agua-field" disabled={disabled} invalid={isInvalid}>
      <Field.Label className="agua-field-label">{label}</Field.Label>
      <BaseSelect.Root
        value={value}
        onValueChange={(next) => {
          if (typeof next === "string") {
            onChange(next as T);
          }
        }}
        disabled={disabled}
      >
        <BaseSelect.Trigger
          className="agua-select-trigger"
          data-invalid={isInvalid ? "true" : "false"}
        >
          <BaseSelect.Value className="agua-select-value">
            {selectedOption?.label ?? value}
          </BaseSelect.Value>
          <BaseSelect.Icon className="agua-select-chevron">
            <ChevronDownIcon />
          </BaseSelect.Icon>
        </BaseSelect.Trigger>
        <BaseSelect.Portal>
          <BaseSelect.Positioner
            className="agua-select-positioner"
            alignItemWithTrigger
          >
            <BaseSelect.Popup className="agua-select-popup">
              <BaseSelect.List className="agua-select-list">
                {options.map((opt) => (
                  <BaseSelect.Item
                    key={opt.value}
                    value={opt.value}
                    disabled={opt.disabled ?? false}
                    className="agua-select-item"
                  >
                    <span className="agua-select-item-copy">
                      <BaseSelect.ItemText className="agua-select-item-label">
                        {opt.label}
                      </BaseSelect.ItemText>
                      {opt.description ? (
                        <span className="agua-select-item-desc">
                          {opt.description}
                        </span>
                      ) : null}
                    </span>
                    <BaseSelect.ItemIndicator className="agua-select-check">
                      <CheckIcon />
                    </BaseSelect.ItemIndicator>
                  </BaseSelect.Item>
                ))}
              </BaseSelect.List>
            </BaseSelect.Popup>
          </BaseSelect.Positioner>
        </BaseSelect.Portal>
      </BaseSelect.Root>
      {error ? (
        <Field.Error className="agua-field-error" match>
          {error}
        </Field.Error>
      ) : hint ? (
        <Field.Description className="agua-field-hint">
          {hint}
        </Field.Description>
      ) : null}
    </Field.Root>
  );
}
