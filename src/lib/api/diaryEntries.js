import { supabase } from '../supabaseClient'

// `created_at` ya es timestamptz (hora completa) en el schema — antes se
// recortaba a solo fecha (`date`) porque nada la necesitaba. `createdAt`
// conserva el timestamp íntegro para el sello "Hoy · 14:20" del Diario
// (handoff `design_handoff_crear_diario_materiales`); `date` se queda
// tal cual porque ProjectDetailPage.jsx todavía la usa para el cómputo
// de "días trabajados" y el resumen de última entrada.
// `diary_photos` viene embebido vía el join automático de PostgREST (FK
// diary_photos.diary_entry_id -> diary_entries.id) — una sola consulta,
// sin N+1. Se ordena por `position` para respetar el orden en que se
// añadieron dentro del compositor.
function fromRow(row) {
  const photos = [...(row.diary_photos ?? [])]
    .sort((a, b) => a.position - b.position)
    .map((p) => ({ id: p.id, url: p.url }))
  return {
    id: row.id,
    note: row.content,
    date: row.created_at.slice(0, 10),
    createdAt: row.created_at,
    photos,
  }
}

export async function fetchDiaryEntries(projectId) {
  const { data, error } = await supabase
    .from('diary_entries')
    .select('*, diary_photos(id, url, position)')
    .eq('project_id', projectId)
    .order('created_at', { ascending: true })
  if (error) throw error
  return data.map(fromRow)
}

export async function createDiaryEntry(projectId, note) {
  const { data, error } = await supabase
    .from('diary_entries')
    .insert({ project_id: projectId, content: note })
    .select()
    .single()
  if (error) throw error
  return fromRow(data)
}

export async function updateDiaryEntry(id, note) {
  const { data, error } = await supabase
    .from('diary_entries')
    .update({ content: note })
    .eq('id', id)
    .select()
    .single()
  if (error) throw error
  return fromRow(data)
}

export async function deleteDiaryEntry(id) {
  const { error } = await supabase.from('diary_entries').delete().eq('id', id)
  if (error) throw error
}

// Una fila por foto — se añaden y se borran, nunca se editan (ver nota
// en schema.sql). `position` fija el orden dentro de la entrada.
export async function addDiaryPhoto(diaryEntryId, url, position) {
  const { data, error } = await supabase
    .from('diary_photos')
    .insert({ diary_entry_id: diaryEntryId, url, position })
    .select()
    .single()
  if (error) throw error
  return { id: data.id, url: data.url }
}

export async function deleteDiaryPhoto(id) {
  const { error } = await supabase.from('diary_photos').delete().eq('id', id)
  if (error) throw error
}
