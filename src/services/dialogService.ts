export type AppDialogKind = "alert" | "confirm";

export interface AppDialogRequest {
  id: number;
  kind: AppDialogKind;
  message: string;
  resolve: (accepted: boolean) => void;
}

let activeDialog: AppDialogRequest | null = null;
const dialogQueue: AppDialogRequest[] = [];
const listeners = new Set<(dialog: AppDialogRequest | null) => void>();
let nextDialogId = 1;

const publish = () => {
  listeners.forEach((listener) => listener(activeDialog));
};

const requestDialog = (kind: AppDialogKind, message: string) =>
  new Promise<boolean>((resolve) => {
    const request: AppDialogRequest = {
      id: nextDialogId++,
      kind,
      message,
      resolve,
    };

    if (activeDialog) {
      dialogQueue.push(request);
      return;
    }

    activeDialog = request;
    publish();
  });

export const appAlert = (message: string) =>
  requestDialog("alert", message);

export const appConfirm = (message: string) =>
  requestDialog("confirm", message);

export const subscribeToDialogs = (
  listener: (dialog: AppDialogRequest | null) => void,
) => {
  listeners.add(listener);
  listener(activeDialog);
  return () => {
    listeners.delete(listener);
  };
};

export const settleDialog = (accepted: boolean) => {
  if (!activeDialog) return;

  const current = activeDialog;
  activeDialog = dialogQueue.shift() || null;
  current.resolve(accepted);
  publish();
};
