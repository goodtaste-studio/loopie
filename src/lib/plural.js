// La unidad es texto libre elegido al crear el proyecto (fila, vuelta,
// granny, punto...), sin plural guardado aparte.
export function pluralizeUnit(unit) {
  if (!unit) return ''
  // Abreviaturas sin vocal ("cm") y unidades ya escritas en plural.
  if (!/[aeiouáéíóú]/i.test(unit) || /s$/i.test(unit)) return unit
  const accented = unit.match(/^(.*)([áéíóú])n$/i)
  if (accented) {
    const plain = { á: 'a', é: 'e', í: 'i', ó: 'o', ú: 'u' }[accented[2].toLowerCase()]
    return `${accented[1]}${plain}nes`
  }
  if (/z$/i.test(unit)) return `${unit.slice(0, -1)}ces`
  // Vocal, o "y" tras consonante ("granny").
  if (/([aeiouáéíóú]|[^aeiouáéíóú]y)$/i.test(unit)) return `${unit}s`
  return `${unit}es`
}

export function unitFor(count, unit) {
  return count === 1 ? unit : pluralizeUnit(unit)
}
