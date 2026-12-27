/**
 * A sheet of paper folded into an "A". app/icon.svg is the same drawing, so
 * keep them in step.
 */
export function Logo() {
  return (
    <span className="logo">
      <svg viewBox="0 0 48 48" aria-hidden="true">
        <path className="sheet-left" d="M24 3L3 45h12l9-18z" fill="#5a2fd0" />
        <path className="sheet-right" d="M24 3l21 42H33l-9-18z" fill="#ff8a66" />
        <path className="fold" d="M24 27l9 18H15z" fill="#ffc53d" />
      </svg>
      Ajaia Docs
    </span>
  );
}
