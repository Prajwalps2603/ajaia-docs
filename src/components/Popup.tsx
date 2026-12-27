"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";

const ICONS = {
  trash: "M4 7h16M9.5 7V4.5h5V7M6.5 7l1 12.5h9l1-12.5M10.5 11v5M13.5 11v5",
  warning: "M12 4L2.8 19.5h18.4zM12 10v4M12 16.8h.01",
  link: "M9 15l6-6M10.5 6.5l1.8-1.8a4 4 0 0 1 5.7 5.7l-1.8 1.8M13.5 17.5l-1.8 1.8a4 4 0 0 1-5.7-5.7l1.8-1.8",
};

interface Props {
  icon: keyof typeof ICONS;
  title: string;
  confirmLabel: string;
  /** Red styling, for actions that lose something. */
  danger?: boolean;
  children: ReactNode;
  onConfirm: () => void;
  onCancel: () => void;
}

/** The app's own popup, used instead of the browser's confirm and prompt boxes. */
export function Popup({ icon, title, confirmLabel, danger, children, onConfirm, onCancel }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const id = useId();

  // A modal dialog keeps focus inside, closes on Escape and starts on its first control.
  useEffect(() => {
    dialog.current?.showModal();
  }, []);

  return (
    <dialog
      ref={dialog}
      className={danger ? "popup danger" : "popup"}
      aria-labelledby={`${id}title`}
      aria-describedby={`${id}body`}
      onClose={() => (dialog.current?.returnValue === "confirm" ? onConfirm() : onCancel())}
    >
      <form method="dialog">
        <span className="popup-icon" aria-hidden="true">
          <svg viewBox="0 0 24 24"><path d={ICONS[icon]} /></svg>
        </span>
        <h2 id={`${id}title`}>{title}</h2>
        <div id={`${id}body`} className="popup-body">{children}</div>
        <div className="popup-actions">
          {/* Not a submit button, so pressing Enter in a field confirms. */}
          <button type="button" className="button" onClick={() => dialog.current?.close()}>Cancel</button>
          <button className="button primary" value="confirm">{confirmLabel}</button>
        </div>
      </form>
    </dialog>
  );
}
