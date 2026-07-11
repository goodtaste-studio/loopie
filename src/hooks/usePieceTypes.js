import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabaseClient'
import { DEFAULT_PIECE_TYPE_NAMES } from '../data/pieceTypes'

function fromRow(row) {
  return { id: row.id, label: row.name }
}

// La primera vez que entra una usuaria nueva, custom_categories está vacía:
// se siembran los nombres por defecto para que no vea la app en blanco.
async function seedDefaults(userId) {
  const rows = DEFAULT_PIECE_TYPE_NAMES.map((name) => ({
    user_id: userId,
    name,
  }))
  const { data, error } = await supabase
    .from('custom_categories')
    .insert(rows)
    .select()
  if (error) throw error
  return data.map(fromRow)
}

export function usePieceTypes(userId) {
  const [pieceTypes, setPieceTypes] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!userId) return
    let isMounted = true

    async function load() {
      const { data, error } = await supabase
        .from('custom_categories')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: true })

      if (error) {
        console.error(error)
        if (isMounted) setLoading(false)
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
  }, [userId])

  const addPieceType = async (label) => {
    const trimmed = label.trim()
    if (!trimmed) return null

    const existing = pieceTypes.find(
      (pieceType) => pieceType.label.toLowerCase() === trimmed.toLowerCase(),
    )
    if (existing) return existing.id

    const { data, error } = await supabase
      .from('custom_categories')
      .insert({ user_id: userId, name: trimmed })
      .select()
      .single()
    if (error) {
      console.error(error)
      return null
    }
    const created = fromRow(data)
    setPieceTypes((prev) => [...prev, created])
    return created.id
  }

  const removePieceType = async (id) => {
    setPieceTypes((prev) => prev.filter((pieceType) => pieceType.id !== id))
    const { error } = await supabase
      .from('custom_categories')
      .delete()
      .eq('id', id)
    if (error) console.error(error)
  }

  return { pieceTypes, addPieceType, removePieceType, loading }
}
