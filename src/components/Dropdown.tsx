"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

interface Props {
  /** Accessible name and tooltip of the button. */
  label: string;
  trigger: ReactNode;
  buttonClass: string;
  children: ReactNode;
}

/** A button that opens a small panel. Choosing something, pressing Escape or
 *  clicking elsewhere closes it. */
export function Dropdown({ label, trigger, buttonClass, children }: Props) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setOpen(false);
      root.current?.querySelector("button")?.focus();
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    <div className="dropdown" ref={root}>
      <button
        type="button"
        className={buttonClass}
        title={label}
        aria-label={label}
        aria-expanded={open}
        // Keeps the text selection in the editor.
        onMouseDown={(event) => event.preventDefault()}
        onClick={() => setOpen(!open)}
      >
        {trigger}
      </button>
      {open && (
        <div
          className="dropdown-panel"
          onMouseDown={(event) => event.preventDefault()}
          onClick={(event) => {
            if ((event.target as Element).closest("button")) setOpen(false);
          }}
        >
          {children}
        </div>
      )}
    </div>
  );
}
