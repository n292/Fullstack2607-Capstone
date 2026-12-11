export default function FormField({
  id,
  label,
  error,
  hint,
  as: Control = "input",
  children,
  ...controlProps
}) {
  const errorId = `${id}-error`;
  const hintId = `${id}-hint`;

  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>

      <Control
        id={id}
        name={id}
        aria-invalid={error ? "true" : undefined}
        aria-describedby={error ? errorId : hint ? hintId : undefined}
        {...controlProps}
      >
        {children}
      </Control>

      {error ? (
        <p className="field-error" id={errorId}>
          {error}
        </p>
      ) : (
        hint && (
          <p className="hint" id={hintId}>
            {hint}
          </p>
        )
      )}
    </div>
  );
}