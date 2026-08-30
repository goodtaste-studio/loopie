import { supabase } from '../supabaseClient'

// Registro append-only de "hubo actividad de contador este día" — ver
// counter_activity_days en supabase/schema.sql. `ignoreDuplicates` hace el
// upsert un no-op barato cuando ya existe la fila de hoy, así que es seguro
// llamarlo en cada +1/-1 sin lógica de caché en el cliente.
export async function recordCounterActivity(projectId) {
  const activityDate = new Date().toISOString().slice(0, 10)
  const { error } = await supabase
    .from('counter_activity_days')
    .upsert(
      { project_id: projectId, activity_date: activityDate },
      { onConflict: 'project_id,activity_date', ignoreDuplicates: true },
    )
  if (error) throw error
}

// Reiniciar el contador (ver confirmReset en CounterPage.jsx) borra todo
// el historial de días trabajados — "días trabajados" vuelve a 0.
export async function deleteCounterActivityDays(projectId) {
  const { error } = await supabase
    .from('counter_activity_days')
    .delete()
    .eq('project_id', projectId)
  if (error) throw error
}

export async function fetchCounterActivityDaysCount(projectId) {
  const { count, error } = await supabase
    .from('counter_activity_days')
    .select('activity_date', { count: 'exact', head: true })
    .eq('project_id', projectId)
  if (error) throw error
  return count ?? 0
}
