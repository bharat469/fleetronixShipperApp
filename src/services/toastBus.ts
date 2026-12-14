/**
 * Minimal in-app toast event bus.
 * notificationService publishes; NotificationToastHost (mounted once at the app root) renders.
 */
export interface ToastPayload {
  id: string;
  title: string;
  body?: string;
  onPress?: () => void;
}

type ToastListener = (toast: ToastPayload) => void;

const listeners = new Set<ToastListener>();

export const toastBus = {
  show(toast: ToastPayload): void {
    listeners.forEach((listener) => {
      try {
        listener(toast);
      } catch (e) {
        console.error('[toastBus] listener error:', e);
      }
    });
  },
  subscribe(listener: ToastListener): () => void {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
};

export default toastBus;
