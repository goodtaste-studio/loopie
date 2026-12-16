import { supabase } from '../supabaseClient'

// "Apuntes" (handoff `design_handoff_ficha_apuntes`) — sustituye a Diario.
// `sectionId` es opcional y puede haber quedado en null porque la sección
// que referenciaba se borró (on delete set null en schema.sql): ausencia
// de sección es un estado normal, no un error.
function fromRow(row) {
  return {
    id: row.id,
    text: row.text ?? '',
    photoUrl: row.photo_url ?? null,
    sectionId: row.section_id ?? null,
    createdAt: row.created_at,
  }
}

export async function fetchNotes(projectId) {
  const { data, error } = await supabase
    .from('notes')
    .select('*')
    .eq('project_id', projectId)
    .order('created_at', { ascending: false })
  if (error) throw error
  return data.map(fromRow)
}

export async function createNote(projectId, { text, photoUrl, sectionId }) {
  const { data, error } = await supabase
    .from('notes')
    .insert({
      project_id: projectId,
      text: text || null,
      photo_url: photoUrl || null,
      section_id: sectionId || null,
    })
    .select()
    .single()
  if (error) throw error
  return fromRow(data)
}

export async function deleteNote(id) {
  const { error } = await supabase.from('notes').delete().eq('id', id)
  if (error) throw error
}
