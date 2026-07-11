import { supabase } from '../supabaseClient'

function fromRow(row) {
  return {
    id: row.id,
    name: row.name,
    rounds: row.row_count,
    createdAt: row.created_at,
  }
}

export async function fetchCounterSections(projectId) {
  const { data, error } = await supabase
    .from('counter_sections')
    .select('*')
    .eq('project_id', projectId)
    .order('created_at', { ascending: true })
  if (error) throw error
  return data.map(fromRow)
}

export async function createCounterSection(projectId, { name, rounds = 0 }) {
  const { data, error } = await supabase
    .from('counter_sections')
    .insert({ project_id: projectId, name, row_count: rounds })
    .select()
    .single()
  if (error) throw error
  return fromRow(data)
}

export async function updateCounterSection(id, updates) {
  const payload = {}
  if (updates.name !== undefined) payload.name = updates.name
  if (updates.rounds !== undefined) payload.row_count = updates.rounds
  const { data, error } = await supabase
    .from('counter_sections')
    .update(payload)
    .eq('id', id)
    .select()
    .single()
  if (error) throw error
  return fromRow(data)
}

export async function deleteCounterSection(id) {
  const { error } = await supabase.from('counter_sections').delete().eq('id', id)
  if (error) throw error
}
