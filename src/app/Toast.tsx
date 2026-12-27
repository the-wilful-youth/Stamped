import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { ToastContext, type ToastMessage } from './toastContext'

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<ToastMessage | null>(null)

  const show = useCallback((msg: Omit<ToastMessage, 'id'>) => {
    setToast({ ...msg, id: Date.now() })
  }, [])

  useEffect(() => {
    if (!toast) return
    const timer = setTimeout(() => setToast(null), 6000)
    return () => clearTimeout(timer)
  }, [toast])

  return (
    <ToastContext.Provider value={show}>
      {children}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="chrome panel-in fixed bottom-20 left-1/2 z-50 flex max-w-[calc(100%-2rem)] -translate-x-1/2 items-center gap-3 rounded-xl px-4 py-2.5 text-sm text-text md:bottom-6"
        >
          <span>{toast.text}</span>
          {toast.actionLabel && toast.onAction && (
            <button
              type="button"
              onClick={() => {
                toast.onAction?.()
                setToast(null)
              }}
              className="shrink-0 rounded-md bg-elevated px-2.5 py-1 text-xs font-medium text-visited shadow-[inset_0_0_0_1px_var(--color-line)] outline-none hover:bg-white/[0.08] focus-visible:ring-2 focus-visible:ring-visited"
            >
              {toast.actionLabel}
            </button>
          )}
        </div>
      )}
    </ToastContext.Provider>
  )
}
