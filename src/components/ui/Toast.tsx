'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ComponentType,
  type ReactNode,
} from 'react';
import { X, CheckCircle2, AlertCircle, Info } from 'lucide-react';

export type ToastType = 'success' | 'error' | 'warning' | 'info';

export interface Toast {
  id: string;
  title: string;
  description?: string;
  type: ToastType;
  duration?: number;
}

interface ToastContextValue {
  toasts: Toast[];
  toast: (options: Omit<Toast, 'id'>) => void;
  dismiss: (id: string) => void;
}

const ToastContext = createContext<ToastContextValue | undefined>(undefined);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const toast = useCallback(
    (options: Omit<Toast, 'id'>) => {
      const id = `toast-${Date.now()}`;
      setToasts((prev) => [{ ...options, id }, ...prev]);
      if (options.duration !== 0) {
        setTimeout(() => {
          setToasts((prev) => prev.filter((t) => t.id !== id));
        }, options.duration ?? 4000);
      }
    },
    []
  );

  const dismiss = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const value = useMemo<ToastContextValue>(
    () => ({ toasts, toast, dismiss }),
    [toasts, toast, dismiss]
  );

  return <ToastContext.Provider value={value}>{children}</ToastContext.Provider>;
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return ctx;
}

const TYPE_ICON: Record<ToastType, ComponentType<{ className?: string }>> = {
  success: CheckCircle2,
  error: AlertCircle,
  warning: AlertCircle,
  info: Info,
};

const TYPE_BG: Record<ToastType, string> = {
  success: 'bg-[#1E2E26] border-[#4E9B78]/40',
  error: 'bg-[#3A1E1E] border-[#D65F5F]/40',
  warning: 'bg-[#2E2719] border-[#D9A441]/40',
  info: 'bg-[#1D3329] border-[#C47B4A]/40',
};

export function ToastItem({ toast, onDismiss }: { toast: Toast; onDismiss: (id: string) => void }) {
  const Icon = TYPE_ICON[toast.type];
  const bgClass = TYPE_BG[toast.type];

  return (
    <div
      key={toast.id}
      className={[
        'flex items-center justify-between gap-3 px-4 py-3 rounded-[12px] border text-sm text-[#F4EFE8]',
        bgClass,
        'animate-in fade-in slide-in-from-right-2 duration-200',
      ].join(' ')}
    >
      <div className="flex items-center gap-2">
        <Icon className="w-4 h-4" />
        <div>
          <p className="font-medium text-[#F4EFE8]">{toast.title}</p>
          {toast.description && (
            <p className="text-xs text-[#A7A19A] mt-0.5">{toast.description}</p>
          )}
        </div>
      </div>
      <button
        type="button"
        onClick={() => onDismiss(toast.id)}
        className="text-[#A7A19A] hover:text-[#F4EFE8] cursor-pointer"
      >
        <X className="w-3 h-3" />
      </button>
    </div>
  );
}

export function ToastContainer() {
  const { toasts, dismiss } = useToast();

  if (toasts.length === 0) return null;

  return (
    <div
      className="fixed top-4 right-4 z-50 flex flex-col gap-2 pointer-events-none"
      aria-label="Notifications"
    >
      {toasts.map((t) => (
        <ToastItem key={t.id} toast={t} onDismiss={dismiss} />
      ))}
    </div>
  );
}
