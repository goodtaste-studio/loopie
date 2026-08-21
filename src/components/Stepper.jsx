// Stepper de enteros (handoff `design_handoff_crear_diario_materiales`)
// — Cantidad en Materiales. Entero puro a propósito (spec: "integer
// only, numeric keyboard"), no admite decimales ni texto libre.
function Stepper({ value, onChange, min = 0, max = Infinity }) {
  const current = value ?? 0
  const dec = () => onChange(Math.max(min, current - 1))
  const inc = () => onChange(Math.min(max, current + 1))

  return (
    <div className="flex h-[54px] items-center justify-between rounded-[14px] border-[1.5px] border-ink/20 bg-surface px-1.5">
      <button
        type="button"
        onClick={dec}
        disabled={current <= min}
        aria-label="Restar"
        className="flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-[10px] bg-ink/[0.07] text-ink transition disabled:opacity-30"
      >
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" className="h-3.5 w-3.5">
          <path d="M5 12h14" />
        </svg>
      </button>
      <span className="font-ui text-[17px] font-bold text-ink">{current}</span>
      <button
        type="button"
        onClick={inc}
        disabled={current >= max}
        aria-label="Sumar"
        className="flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-[10px] bg-ink/[0.07] text-ink transition disabled:opacity-30"
      >
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" className="h-3.5 w-3.5">
          <path d="M12 5v14M5 12h14" />
        </svg>
      </button>
    </div>
  )
}

export default Stepper
