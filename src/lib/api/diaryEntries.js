import { supabase } from '../supabaseClient'

function fromRow(row) {
  return { id: row.id, note: row.content, date: row.created_at.slice(0, 10) }
}

export async function fetchDiaryEntries(projectId) {
  const { data, error } = await supabase
    .from('diary_entries')
    .select('*')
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
