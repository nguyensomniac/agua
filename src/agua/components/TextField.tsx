import { Field } from "@base-ui/react/field";
import type { Data, Label } from "../copy/types";

export type TextFieldProps = {
  /** Required so an unlabeled input is unrepresentable. */
  label: Label;
  value: string;
  onChange: (value: string) => void;
  size?: "md" | "display";
  prefix?: Data | undefined;
  placeholder?: Label | Data | undefined;
  hint?: Label | undefined;
  error?: Label | undefined;
  disabled?: boolean;
  inputMode?: "text" | "numeric" | "decimal" | "email";
  autoComplete?: string;
  maxLength?: number;
};

export function TextField({
  label,
  value,
  onChange,
  size = "md",
  prefix,
  placeholder,
  hint,
  error,
  disabled = false,
  inputMode = "text",
  autoComplete,
  maxLength,
}: TextFieldProps) {
  const isInvalid = Boolean(error);

  return (
    <Field.Root
      className="agua-field"
      disabled={disabled}
      invalid={isInvalid}
    >
      <Field.Label className="agua-field-label">{label}</Field.Label>
      <div
        className="agua-field-box"
        data-size={size}
        data-invalid={isInvalid ? "true" : "false"}
      >
        {prefix ? (
          <span className="agua-field-prefix" aria-hidden="true">
            {prefix}
          </span>
        ) : null}
        <Field.Control
          className="agua-field-input"
          value={value}
          onValueChange={onChange}
          placeholder={placeholder}
          inputMode={inputMode}
          autoComplete={autoComplete}
          maxLength={maxLength}
          data-size={size}
          data-invalid={isInvalid ? "true" : "false"}
        />
      </div>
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
