import { supabase } from '../supabaseClient'

// Convención de ruta {user_id}/{archivo} — coincide con la policy de
// storage.objects en supabase/schema.sql, que solo deja escribir dentro
// de la propia carpeta del usuario.
export async function uploadCoverImage(file, userId) {
  const ext = file.name.split('.').pop() || 'jpg'
  const path = `${userId}/${crypto.randomUUID()}.${ext}`

  const { error } = await supabase.storage
    .from('project-covers')
    .upload(path, file, { cacheControl: '3600', upsert: false })
  if (error) throw error

  const { data } = supabase.storage.from('project-covers').getPublicUrl(path)
  return data.publicUrl
}
