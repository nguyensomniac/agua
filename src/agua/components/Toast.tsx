import { Toast as BaseToast } from "@base-ui/react/toast";
import type { Label } from "../copy/types";

export type AguaToastOptions = {
  title: Label;
  description?: Label;
};

const toastManager = BaseToast.createToastManager();

export function showToast({ title, description }: AguaToastOptions) {
  return toastManager.add({
    title,
    description,
    timeout: 3200,
  });
}

function ToastList() {
  const { toasts } = BaseToast.useToastManager();

  return (
    <BaseToast.Portal>
      <BaseToast.Viewport className="agua-toast-viewport">
        {toasts.map((toast) => (
          <BaseToast.Root
            key={toast.id}
            toast={toast}
            swipeDirection="down"
            className="agua-toast"
          >
            <BaseToast.Content className="agua-toast-content">
              <BaseToast.Title className="agua-toast-title" />
              {toast.description ? (
                <BaseToast.Description className="agua-toast-description" />
              ) : null}
            </BaseToast.Content>
          </BaseToast.Root>
        ))}
      </BaseToast.Viewport>
    </BaseToast.Portal>
  );
}

export function AguaToaster() {
  return (
    <BaseToast.Provider toastManager={toastManager} limit={3}>
      <ToastList />
    </BaseToast.Provider>
  );
}
