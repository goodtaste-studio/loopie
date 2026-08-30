import { supabase } from '../supabaseClient'

// Preferencias a nivel de cuenta (no de proyecto ni de dispositivo) — hoy
// solo el toggle del cronómetro de Contador. Apagado por defecto: la
// AUSENCIA de fila en user_preferences ya se lee como false, no hace
// falta sembrar nada al crear la cuenta (a diferencia de custom_categories).
export async function fetchTimerEnabled(userId) {
  const { data, error } = await supabase
    .from('user_preferences')
    .select('timer_enabled')
    .eq('user_id', userId)
    .maybeSingle()
  if (error) throw error
  return data?.timer_enabled ?? false
}

export async function setTimerEnabled(userId, enabled) {
  const { error } = await supabase
    .from('user_preferences')
    .upsert({ user_id: userId, timer_enabled: enabled }, { onConflict: 'user_id' })
  if (error) throw error
}
