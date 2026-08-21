// Hoja inferior genérica (handoff `design_handoff_crear_diario_materiales`)
// — hoy solo la usa el selector de Categoría, pero no lleva nada
// específico de esa pantalla. Reutiliza la animación `csheet` ya definida
// en index.css para el sheet de Secciones del Contador.
//
// Deliberadamente SIN createPortal propio: quien la usa ya vive dentro de
// un contenedor `fixed` que a su vez es un portal a document.body (ver
// ProjectFormModal), así que no hace falta escapar de nada — y no
// convenía forzarlo: con dos `createPortal` independientes compitiendo en
// la misma raíz (este + el modal de reasignar categoría, cada uno
// montándose/desmontándose condicionalmente) React llegó a lanzar "Target
// container is not a DOM element" en pruebas reales. Si algún día se usa
// en un contexto que sí necesite escapar overflow/stacking, portarlo
// entonces — no antes.
function BottomSheet({ open, onClose, title, children }) {
  if (!open) return null

  return (
    <div className="fixed inset-0 z-[70]">
      <div className="absolute inset-0 bg-ink/50" onClick={onClose} />
      <div className="animate-counter-sheet absolute inset-x-0 bottom-0 max-h-[85%] overflow-y-auto rounded-t-[28px] bg-bone px-5 pb-7 pt-5 shadow-[0_-12px_40px_rgba(58,52,46,0.25)]">
        <div className="mb-5 flex items-center justify-between gap-3">
          <h2 className="font-journal text-2xl font-semibold text-ink">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-full bg-ink/[0.07] text-ink transition hover:bg-ink/[0.12]"
          >
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4">
              <path d="M18 6 6 18M6 6l12 12" />
            </svg>
          </button>
        </div>
        {children}
      </div>
    </div>
  )
}

export default BottomSheet
