// Cambios del contador que todavía no han llegado a Supabase. Viven en
// localStorage para sobrevivir a un refresh o a cerrar la app sin red.
// Forma: { [projectId]: { updates, activityDays } }
const KEY_PREFIX = 'loopie:pendingProgress:'

export function readPendingProgress(userId) {
  try {
    return JSON.parse(localStorage.getItem(KEY_PREFIX + userId)) ?? {}
  } catch {
    return {}
  }
}

export function writePendingProgress(userId, pending) {
  try {
    if (Object.keys(pending).length === 0) localStorage.removeItem(KEY_PREFIX + userId)
    else localStorage.setItem(KEY_PREFIX + userId, JSON.stringify(pending))
  } catch {
    // localStorage no disponible (modo privado, cuota): la cola sigue en
    // memoria y se reintenta mientras la app esté abierta.
  }
}
