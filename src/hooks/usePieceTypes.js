import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabaseClient'
import { CATEGORY_COLOR_BY_NAME, DEFAULT_PIECE_TYPE_NAMES } from '../data/pieceTypes'

function fromRow(row) {
  return { id: row.id, label: row.name, color: row.color ?? null }
}

// La primera vez que entra una usuaria nueva, custom_categories está vacía:
// se siembran los nombres por defecto para que no vea la app en blanco.
// `upsert` + `ignoreDuplicates` (apoyado en el unique de (user_id, name) de
// schema.sql) en vez de `insert`: bajo StrictMode, este efecto puede
// dispararse dos veces casi a la vez y ambas llamadas verían la tabla
// vacía — sin esto, insertaban las 5 categorías por duplicado. Como
// `ignoreDuplicates` hace que el `select()` posterior al upsert solo
// devuelva las filas recién insertadas (no las que ya existían), se
// vuelve a pedir el set completo aparte.
async function seedDefaults(userId) {
  const rows = DEFAULT_PIECE_TYPE_NAMES.map((name) => ({
    user_id: userId,
    name,
    color: CATEGORY_COLOR_BY_NAME[name] ?? null,
  }))
  const { error } = await supabase
    .from('custom_categories')
    .upsert(rows, { onConflict: 'user_id,name', ignoreDuplicates: true })
  if (error) throw error

  const { data, error: fetchError } = await supabase
    .from('custom_categories')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: true })
  if (fetchError) throw fetchError
  return data.map(fromRow)
}

export function usePieceTypes(userId) {
  const [pieceTypes, setPieceTypes] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    if (!userId) return
    let isMounted = true
    setLoading(true)
    setError(false)

    async function load() {
      const { data, error } = await supabase
        .from('custom_categories')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: true })

      if (error) {
        console.error(error)
        if (isMounted) {
          setError(true)
          setLoading(false)
        }
        return
      }

      let result = data.map(fromRow)
      if (result.length === 0) {
        try {
          result = await seedDefaults(userId)
        } catch (seedError) {
          console.error(seedError)
        }
      }

      if (isMounted) {
        setPieceTypes(result)
        setLoading(false)
      }
    }

    load()
    return () => {
      isMounted = false
    }
  }, [userId, reloadKey])

  const addPieceType = async (label) => {
    const trimmed = label.trim()
    if (!trimmed) return null

    const existing = pieceTypes.find(
      (pieceType) => pieceType.label.toLowerCase() === trimmed.toLowerCase(),
    )
    if (existing) return existing.id

    // upsert (no insert): si el chequeo de arriba se salta por una carrera
    // (dos pestañas, estado local desactualizado) y el nombre ya existe en
    // la base para esta cuenta, el unique de (user_id, name) lo convierte
    // en un no-op en vez de un error — y de todas formas devuelve la fila.
    const { data, error } = await supabase
      .from('custom_categories')
      .upsert({ user_id: userId, name: trimmed }, { onConflict: 'user_id,name' })
      .select()
      .single()
    if (error) {
      console.error(error)
      return null
    }
    const created = fromRow(data)
    setPieceTypes((prev) =>
      prev.some((pieceType) => pieceType.id === created.id)
        ? prev
        : [...prev, created],
    )
    return created.id
  }

  const removePieceType = async (id) => {
    const previous = pieceTypes
    setPieceTypes((prev) => prev.filter((pieceType) => pieceType.id !== id))
    const { error } = await supabase
      .from('custom_categories')
      .delete()
      .eq('id', id)
    if (error) {
      console.error(error)
      setPieceTypes(previous)
    }
  }

  // `color` es una de CATEGORY_COLOR_KEYS o null (vuelve al tratamiento
  // neutro). Aplica igual a categorías de fábrica y custom — ver
  // isPermanentCategory para lo que sigue sin poder tocarse (borrar,
  // renombrar) en las de fábrica.
  const updatePieceTypeColor = async (id, color) => {
    const previous = pieceTypes
    setPieceTypes((prev) =>
      prev.map((pieceType) =>
        pieceType.id === id ? { ...pieceType, color } : pieceType,
      ),
    )
    const { error } = await supabase
      .from('custom_categories')
      .update({ color })
      .eq('id', id)
    if (error) {
      console.error(error)
      setPieceTypes(previous)
    }
  }

  return {
    pieceTypes,
    addPieceType,
    removePieceType,
    updatePieceTypeColor,
    loading,
    error,
    reload: () => setReloadKey((key) => key + 1),
  }
}
