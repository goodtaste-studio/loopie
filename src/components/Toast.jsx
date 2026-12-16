import { useEffect } from 'react'
import { createPortal } from 'react-dom'

const AUTO_DISMISS_MS = 4000

function ToastIcon({ icon }) {
  if (icon === 'check') {
    return (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="h-[18px] w-[18px] shrink-0 text-lime"
      >
        <polyline points="4 12.5 9.5 18 20 6" />
      </svg>
    )
  }
  if (icon === 'warning') {
    return (
      <span aria-hidden="true" className="flex h-[18px] w-[18px] shrink-0 items-center justify-center font-ui text-base font-bold text-lime">
        !
      </span>
    )
  }
  if (icon === 'archive') {
    return (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="h-[18px] w-[18px] shrink-0 text-lime"
      >
        <rect x="3" y="4" width="18" height="5" rx="1.5" />
        <path d="M5 9v9a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V9" />
        <path d="M10 13h4" />
      </svg>
    )
  }
  if (icon === 'trash') {
    return (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="h-[18px] w-[18px] shrink-0 text-lime"
      >
        <path d="M3 6h18" />
        <path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
        <path d="m19 6-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
      </svg>
    )
  }
  return null
}

// Toast/snackbar compartido — Duplicar (P2) y Archivar (P1, tras navegar)
// lo usan por igual, ver handoff `design_handoff_p2_duplicar_archivar`. Un
// solo toast vivo a la vez: el padre guarda un único `toast` en estado, así
// que al llamar a `setToast` de nuevo el nuevo reemplaza al anterior.
function Toast({ toast, onDismiss }) {
  useEffect(() => {
    if (!toast) return undefined
    const timer = setTimeout(onDismiss, AUTO_DISMISS_MS)
    return () => clearTimeout(timer)
  }, [toast, onDismiss])

  if (!toast) return null

  return createPortal(
    <div className="brand-v2 fixed bottom-[92px] left-1/2 z-50 flex w-[calc(100%-44px)] max-w-[400px] -translate-x-1/2 items-center gap-3 rounded-2xl bg-ink px-4 py-3 shadow-[0_16px_34px_rgba(58,52,46,0.4)]">
      <ToastIcon icon={toast.icon} />
      <p className="min-w-0 flex-1 font-ui text-[13.5px] font-medium text-bone">{toast.message}</p>
      {toast.actions?.length > 0 && (
        <div className="flex shrink-0 items-center">
          {toast.actions.map((action) => (
            <button
              key={action.label}
              type="button"
              onClick={() => {
                action.onClick()
                onDismiss()
              }}
              className={`flex min-h-11 items-center rounded-lg px-2 font-ui text-[13px] font-bold transition active:scale-95 ${
                action.tone === 'lime' ? 'text-lime' : 'text-bone'
              }`}
            >
              {action.label}
            </button>
          ))}
        </div>
      )}
    </div>,
    document.body,
  )
}

export default Toast
