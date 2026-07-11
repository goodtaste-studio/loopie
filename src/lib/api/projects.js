import { supabase } from '../supabaseClient'

// Mapea entre las columnas de la tabla `projects` (snake_case) y la forma
// que ya usan los componentes de la app (camelCase), para no tener que
// tocar la UI al conectar el backend real.
function fromRow(row) {
  return {
    id: row.id,
    name: row.name,
    description: row.description ?? '',
    cover: row.cover_image_url,
    craftType: row.type,
    status: row.status,
    recipient: row.recipient,
    pieceType: row.piece_type,
    difficulty: row.difficulty,
    progress: row.progress,
    createdAt: row.created_at ? row.created_at.slice(0, 10) : null,
    finishedAt: row.completed_at ? row.completed_at.slice(0, 10) : null,
  }
}

function toRow(project) {
  const row = {}
  if (project.name !== undefined) row.name = project.name
  if (project.description !== undefined) row.description = project.description ?? ''
  if (project.cover !== undefined) row.cover_image_url = project.cover ?? null
  if (project.craftType !== undefined) row.type = project.craftType
  if (project.status !== undefined) row.status = project.status
  if (project.recipient !== undefined) row.recipient = project.recipient
  if (project.pieceType !== undefined) row.piece_type = project.pieceType || null
  if (project.difficulty !== undefined) row.difficulty = project.difficulty
  if (project.progress !== undefined) row.progress = project.progress
  if (project.finishedAt !== undefined) {
    row.completed_at = project.finishedAt ? `${project.finishedAt}T00:00:00Z` : null
  }
  return row
}

export async function fetchProjects(userId) {
  const { data, error } = await supabase
    .from('projects')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
  if (error) throw error
  return data.map(fromRow)
}

export async function insertProject(userId, project) {
  const { data, error } = await supabase
    .from('projects')
    .insert({ ...toRow(project), user_id: userId })
    .select()
    .single()
  if (error) throw error
  return fromRow(data)
}

export async function updateProjectRow(id, updates) {
  const { data, error } = await supabase
    .from('projects')
    .update(toRow(updates))
    .eq('id', id)
    .select()
    .single()
  if (error) throw error
  return fromRow(data)
}

// counter_sections, diary_entries y materials tienen FK con
// `on delete cascade` hacia projects, así que basta con borrar la fila
// del proyecto para que todos sus datos relacionados desaparezcan.
export async function deleteProjectRow(id) {
  const { error } = await supabase.from('projects').delete().eq('id', id)
  if (error) throw error
}
