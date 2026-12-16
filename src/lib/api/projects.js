import { supabase } from '../supabaseClient'

// Mapea entre las columnas de la tabla `projects` (snake_case) y la forma
// que ya usan los componentes de la app (camelCase), para no tener que
// tocar la UI al conectar el backend real.
function fromRow(row) {
  return {
    id: row.id,
    name: row.name,
    cover: row.cover_image_url,
    craftType: row.type,
    status: row.status,
    recipient: row.recipient,
    pieceType: row.piece_type,
    difficulty: row.difficulty,
    unitLabel: row.unit_label ?? 'fila',
    targetCount: row.target_count,
    patternName: row.pattern_name ?? '',
    designer: row.designer ?? '',
    currentCount: row.current_count ?? 0,
    sectionStart: row.section_start ?? 0,
    timeSpentSeconds: row.time_spent_seconds ?? 0,
    createdAt: row.created_at ? row.created_at.slice(0, 10) : null,
    finishedAt: row.completed_at ? row.completed_at.slice(0, 10) : null,
    lastActivityAt: row.last_activity_at ?? row.created_at,
  }
}

function toRow(project) {
  const row = {}
  if (project.name !== undefined) row.name = project.name
  if (project.cover !== undefined) row.cover_image_url = project.cover ?? null
  if (project.craftType !== undefined) row.type = project.craftType
  if (project.status !== undefined) row.status = project.status
  if (project.recipient !== undefined) row.recipient = project.recipient
  if (project.pieceType !== undefined) row.piece_type = project.pieceType || null
  if (project.difficulty !== undefined) row.difficulty = project.difficulty
  if (project.unitLabel !== undefined) row.unit_label = project.unitLabel || 'fila'
  if (project.targetCount !== undefined) row.target_count = project.targetCount || null
  if (project.patternName !== undefined) row.pattern_name = project.patternName
  if (project.designer !== undefined) row.designer = project.designer
  if (project.currentCount !== undefined) row.current_count = project.currentCount
  if (project.sectionStart !== undefined) row.section_start = project.sectionStart
  if (project.timeSpentSeconds !== undefined) row.time_spent_seconds = project.timeSpentSeconds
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
    .update({ ...toRow(updates), last_activity_at: new Date().toISOString() })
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

// Mueve todos los proyectos de una categoría a otra en una sola consulta
// (no un update por proyecto) — paso previo a borrar una categoría en uso,
// ver requestRemovePieceType en ProjectFormModal.jsx. `.eq('user_id', ...)`
// además de RLS: pertenece al mismo patrón defensivo que el resto de este
// archivo, no es la única barrera.
export async function reassignProjectsPieceType(userId, fromPieceTypeId, toPieceTypeId) {
  const { data, error } = await supabase
    .from('projects')
    .update({ piece_type: toPieceTypeId })
    .eq('user_id', userId)
    .eq('piece_type', fromPieceTypeId)
    .select()
  if (error) throw error
  return data.map(fromRow)
}
