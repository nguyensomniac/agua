import { Field } from "@base-ui/react/field";
import type { Data, Label } from "../copy/types";

export type TextareaProps = {
  /** Required so an unlabeled textarea is unrepresentable. */
  label: Label;
  value: string;
  onChange: (value: string) => void;
  placeholder?: Label | Data | undefined;
  hint?: Label | undefined;
  error?: Label | undefined;
  disabled?: boolean;
  rows?: number;
  maxLength?: number;
};

export function Textarea({
  label,
  value,
  onChange,
  placeholder,
  hint,
  error,
  disabled = false,
  rows = 3,
  maxLength,
}: TextareaProps) {
  const isInvalid = Boolean(error);

  return (
    <Field.Root className="agua-field" disabled={disabled} invalid={isInvalid}>
      <Field.Label className="agua-field-label">{label}</Field.Label>
      <Field.Control
        render={<textarea rows={rows} />}
        className="agua-field-textarea"
        value={value}
        onValueChange={onChange}
        placeholder={placeholder}
        maxLength={maxLength}
        data-invalid={isInvalid ? "true" : "false"}
      />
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
