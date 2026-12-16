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

// Mismo patrón que uploadCoverImage, bucket propio para fotos del Diario.
export async function uploadDiaryPhoto(file, userId) {
  const ext = file.name.split('.').pop() || 'jpg'
  const path = `${userId}/${crypto.randomUUID()}.${ext}`

  const { error } = await supabase.storage
    .from('diary-photos')
    .upload(path, file, { cacheControl: '3600', upsert: false })
  if (error) throw error

  const { data } = supabase.storage.from('diary-photos').getPublicUrl(path)
  return data.publicUrl
}

// Borra el archivo real del bucket a partir de su URL pública — al
// contrario que la fila de diary_photos (que cae sola por cascade al
// borrar la entrada), el objeto de Storage no se limpia solo. Se
// extrae la ruta {user_id}/{archivo} recortando todo lo anterior al
// nombre del bucket en la URL pública, en vez de reconstruirla a mano.
export async function deleteDiaryPhotoFile(url) {
  const marker = '/diary-photos/'
  const index = url.indexOf(marker)
  if (index === -1) return
  const path = url.slice(index + marker.length)
  const { error } = await supabase.storage.from('diary-photos').remove([path])
  if (error) throw error
}

// Apuntes reutiliza el bucket `diary-photos` (mismas policies, nada que
// aprovisionar) — el cambio de Diario a Apuntes es de producto, no de
// almacenamiento; las fotos migradas ya viven ahí.
export async function uploadNotePhoto(file, userId) {
  const ext = file.name.split('.').pop() || 'jpg'
  const path = `${userId}/${crypto.randomUUID()}.${ext}`

  const { error } = await supabase.storage
    .from('diary-photos')
    .upload(path, file, { cacheControl: '3600', upsert: false })
  if (error) throw error

  const { data } = supabase.storage.from('diary-photos').getPublicUrl(path)
  return data.publicUrl
}

export async function deleteNotePhotoFile(url) {
  return deleteDiaryPhotoFile(url)
}
