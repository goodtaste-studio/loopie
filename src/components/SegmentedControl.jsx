// Control segmentado — Tipo/Destinatario/Ritmo en el formulario de
// proyecto (handoff `design_handoff_crear_diario_materiales`). Track
// tintado + segmento activo como "isla" de superficie, distinto del
// Chip (pills sueltas) usado en Materiales.
function SegmentedControl({ options, value, onChange }) {
  return (
    <div className="flex gap-[5px] rounded-[14px] bg-ink/[0.07] p-[5px]">
      {options.map((option) => {
        const active = value === option.id
        return (
          <button
            key={option.id}
            type="button"
            onClick={() => onChange(option.id)}
            className={`flex h-11 flex-1 items-center justify-center gap-1.5 rounded-[10px] px-2 font-ui text-[15px] transition ${
              active
                ? 'bg-surface font-bold text-ink shadow-[0_1px_3px_rgba(58,52,46,0.12)]'
                : 'font-medium text-[#8A8278]'
            }`}
          >
            {option.icon}
            {option.label}
          </button>
        )
      })}
    </div>
  )
}

export default SegmentedControl
