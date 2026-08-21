import { useEffect, useState } from 'react'

function formatDisplay(value) {
  if (value == null) return ''
  return value.toFixed(2).replace('.', ',')
}

// Input de moneda es-ES (handoff `design_handoff_crear_diario_materiales`)
// — Precio en Materiales. `value`/`onChange` trabajan en número (o null),
// la coma decimal es solo de presentación; el parseo la traduce a punto
// antes de convertir a Number.
//
// Solo resincroniza el texto visible desde `value` mientras el input NO
// tiene el foco: como `onChange` reporta el número en cada pulsación,
// sincronizar siempre re-formatearía "12," a "12,00" a media escritura y
// se comería la coma que la usuaria acaba de teclear.
function CurrencyInput({ value, onChange, placeholder = '0,00' }) {
  const [text, setText] = useState(() => formatDisplay(value))
  const [focused, setFocused] = useState(false)

  useEffect(() => {
    if (!focused) setText(formatDisplay(value))
  }, [value, focused])

  const handleChange = (event) => {
    const cleaned = event.target.value.replace(/[^0-9,]/g, '')
    const [whole, ...rest] = cleaned.split(',')
    const next = rest.length > 0 ? `${whole},${rest.join('')}` : cleaned
    setText(next)

    if (next === '' || next === ',') {
      onChange(null)
      return
    }
    const numeric = Number(next.replace(',', '.'))
    if (!Number.isNaN(numeric)) onChange(numeric)
  }

  return (
    <div className="flex h-[54px] items-center rounded-[14px] border-[1.5px] border-ink/20 bg-surface px-4 focus-within:border-ink focus-within:shadow-[0_0_0_3px_rgba(58,52,46,0.12)]">
      <input
        type="text"
        inputMode="decimal"
        value={text}
        onChange={handleChange}
        onFocus={() => setFocused(true)}
        onBlur={() => {
          setFocused(false)
          setText(formatDisplay(value))
        }}
        placeholder={placeholder}
        className="w-full min-w-0 bg-transparent font-ui text-[15px] text-ink placeholder:text-ink/40 focus:outline-none"
      />
      <span className="shrink-0 font-ui text-[15px] font-bold text-[#8A8278]">€</span>
    </div>
  )
}

export default CurrencyInput
