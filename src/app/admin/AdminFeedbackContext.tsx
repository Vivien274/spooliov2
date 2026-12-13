"use client";

import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { CheckCircle2, AlertCircle, Info, X, HelpCircle } from "lucide-react";

type ToastTone = "success" | "error" | "info";

interface ToastItem {
  id: string;
  tone: ToastTone;
  message: string;
}

export interface ConfirmOptions {
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: "primary" | "danger";
}

interface AdminFeedbackContextValue {
  toast: {
    success: (message: string) => void;
    error: (message: string) => void;
    info: (message: string) => void;
  };
  confirmDialog: (options: ConfirmOptions) => Promise<boolean>;
}

const AdminFeedbackContext = createContext<AdminFeedbackContextValue | undefined>(undefined);

export function AdminFeedbackProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [confirmState, setConfirmState] = useState<ConfirmOptions | null>(null);
  const confirmResolverRef = useRef<((val: boolean) => void) | null>(null);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = useCallback(
    (tone: ToastTone, message: string) => {
      const clean = message.replace(/^[✅⚠️ℹ️]+\s*/, "").trim();
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev.slice(-3), { id, tone, message: clean }]);
      window.setTimeout(() => {
        dismissToast(id);
      }, 4200);
    },
    [dismissToast]
  );

  const confirmDialog = useCallback((options: ConfirmOptions): Promise<boolean> => {
    return new Promise<boolean>((resolve) => {
      confirmResolverRef.current = resolve;
      setConfirmState(options);
    });
  }, []);

  const handleConfirmDecision = useCallback((accepted: boolean) => {
    const resolver = confirmResolverRef.current;
    confirmResolverRef.current = null;
    setConfirmState(null);
    if (resolver) resolver(accepted);
  }, []);

  useEffect(() => {
    if (!confirmState) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        handleConfirmDecision(false);
      } else if (e.key === "Enter") {
        e.preventDefault();
        handleConfirmDecision(true);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [confirmState, handleConfirmDecision]);

  const toast = {
    success: (msg: string) => pushToast("success", msg),
    error: (msg: string) => pushToast("error", msg),
    info: (msg: string) => pushToast("info", msg),
  };

  return (
    <AdminFeedbackContext.Provider value={{ toast, confirmDialog }}>
      {children}

      {/* Modern Light-Theme Confirmation Modal */}
      {confirmState && (
        <div
          className="fixed inset-0 z-[1300] bg-black/45 backdrop-blur-xs flex items-center justify-center p-4 animate-fade-in font-sans"
          onClick={() => handleConfirmDecision(false)}
        >
          <div
            className="bg-white border border-[#E4E4E0] rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-5"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="admin-confirm-title"
          >
            <div className="flex items-start gap-3.5">
              <div
                className={`w-10 h-10 rounded-2xl border flex items-center justify-center shrink-0 ${
                  confirmState.tone === "danger"
                    ? "bg-red-50 border-red-200 text-red-600"
                    : "bg-orange-50 border-orange-200 text-[#ff4f00]"
                }`}
              >
                <HelpCircle className="w-5 h-5" />
              </div>
              <div className="space-y-1 min-w-0 flex-1">
                <h3
                  id="admin-confirm-title"
                  className="text-base font-extrabold text-gray-950 leading-snug"
                >
                  {confirmState.title}
                </h3>
                <p className="text-xs text-gray-600 leading-relaxed">
                  {confirmState.message}
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => handleConfirmDecision(false)}
                className="px-4 py-2.5 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-800 text-xs font-bold transition-colors cursor-pointer"
              >
                {confirmState.cancelLabel || "Annuler"}
              </button>
              <button
                type="button"
                onClick={() => handleConfirmDecision(true)}
                autoFocus
                className={`px-4 py-2.5 rounded-xl text-white text-xs font-extrabold transition-colors shadow-sm cursor-pointer ${
                  confirmState.tone === "danger"
                    ? "bg-red-600 hover:bg-red-700"
                    : "bg-[#ff4f00] hover:bg-[#e64600]"
                }`}
              >
                {confirmState.confirmLabel || "Confirmer"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modern Floating Toast Stack (bottom-right) */}
      {toasts.length > 0 && (
        <div
          aria-live="polite"
          className="fixed bottom-5 right-5 z-[1400] flex flex-col gap-2.5 max-w-sm w-[calc(100vw-2.5rem)] pointer-events-none font-sans"
        >
          {toasts.map((t) => (
            <div
              key={t.id}
              className="pointer-events-auto bg-white border border-[#E4E4E0] rounded-2xl px-4 py-3 shadow-xl flex items-start gap-3 transition-all"
            >
              <div
                className={`w-7 h-7 rounded-xl border flex items-center justify-center shrink-0 mt-0.5 ${
                  t.tone === "success"
                    ? "bg-emerald-50 border-emerald-200 text-emerald-600"
                    : t.tone === "error"
                    ? "bg-red-50 border-red-200 text-red-600"
                    : "bg-orange-50 border-orange-200 text-[#ff4f00]"
                }`}
              >
                {t.tone === "success" ? (
                  <CheckCircle2 className="w-4 h-4" />
                ) : t.tone === "error" ? (
                  <AlertCircle className="w-4 h-4" />
                ) : (
                  <Info className="w-4 h-4" />
                )}
              </div>
              <p className="text-xs font-semibold text-gray-900 leading-snug flex-1 pt-1">
                {t.message}
              </p>
              <button
                type="button"
                onClick={() => dismissToast(t.id)}
                className="w-6 h-6 rounded-lg text-gray-400 hover:text-gray-800 hover:bg-gray-100 flex items-center justify-center shrink-0 cursor-pointer"
                aria-label="Fermer la notification"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
    </AdminFeedbackContext.Provider>
  );
}

export function useAdminFeedback(): AdminFeedbackContextValue {
  const ctx = useContext(AdminFeedbackContext);
  if (!ctx) {
    // Graceful fallback if rendered outside AdminFeedbackProvider
    return {
      toast: {
        success: (m) => console.log("[Admin Toast]", m),
        error: (m) => console.error("[Admin Toast]", m),
        info: (m) => console.info("[Admin Toast]", m),
      },
      confirmDialog: async ({ message }) => window.confirm(message),
    };
  }
  return ctx;
}
