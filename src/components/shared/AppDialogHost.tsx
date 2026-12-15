import { useEffect, useState } from "react";
import { FaExclamationCircle } from "react-icons/fa";
import {
  settleDialog,
  subscribeToDialogs,
  type AppDialogRequest,
} from "../../services/dialogService";
import "./AppDialogHost.css";

function AppDialogHost() {
  const [dialog, setDialog] = useState<AppDialogRequest | null>(null);

  useEffect(() => subscribeToDialogs(setDialog), []);

  useEffect(() => {
    if (!dialog) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") settleDialog(false);
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [dialog]);

  if (!dialog) return null;

  const isConfirm = dialog.kind === "confirm";

  return (
    <div
      className="app-dialog-overlay"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) settleDialog(false);
      }}
    >
      <section
        className="app-dialog"
        role={isConfirm ? "alertdialog" : "dialog"}
        aria-modal="true"
        aria-labelledby="app-dialog-title"
        aria-describedby="app-dialog-message"
      >
        <div className="app-dialog-heading">
          <span className={`app-dialog-icon${isConfirm ? " confirm" : ""}`}>
            <FaExclamationCircle aria-hidden="true" />
          </span>
          <h2 id="app-dialog-title">
            {isConfirm ? "Təsdiq tələb olunur" : "Bildiriş"}
          </h2>
        </div>
        <p id="app-dialog-message">{dialog.message}</p>
        <div className="app-dialog-actions">
          <button
            type="button"
            className="app-dialog-button primary"
            autoFocus
            onClick={() => settleDialog(true)}
          >
            {isConfirm ? "Təsdiqlə" : "Bağla"}
          </button>
          {isConfirm && (
            <button
              type="button"
              className="app-dialog-button secondary"
              onClick={() => settleDialog(false)}
            >
              Ləğv et
            </button>
          )}
        </div>
      </section>
    </div>
  );
}

export default AppDialogHost;
