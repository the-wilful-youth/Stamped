import { createContext, useContext } from 'react'

export interface ToastMessage {
  id: number
  text: string
  actionLabel?: string
  onAction?: () => void
}

export const ToastContext = createContext<(msg: Omit<ToastMessage, 'id'>) => void>(() => {})

export function useToast() {
  return useContext(ToastContext)
}
