import { useCallback, useEffect, useRef, useState } from 'react'
import {
  fetchProjects,
  insertProject,
  updateProjectRow,
  deleteProjectRow,
  reassignProjectsPieceType,
} from '../lib/api/projects'
import { recordCounterActivity } from '../lib/api/counterActivity'
import { readPendingProgress, writePendingProgress } from '../lib/pendingProgress'

const RETRY_MS = 5000
// Una petición que tarda más que esto ya se muestra como "sin guardar".
const SLOW_SAVE_MS = 6000

export function useProjects(userId) {
  const [projects, setProjects] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)
  const [reloadKey, setReloadKey] = useState(0)
  const [unsavedIds, setUnsavedIds] = useState(() => new Set())
  const pendingRef = useRef({})
  const flushingRef = useRef(false)

  const setUnsaved = useCallback((id, unsaved) => {
    setUnsavedIds((prev) => {
      if (prev.has(id) === unsaved) return prev
      const next = new Set(prev)
      if (unsaved) next.add(id)
      else next.delete(id)
      return next
    })
  }, [])

  // Lo pendiente manda sobre lo que devuelva el servidor: es más reciente.
  const withPending = (project) => ({ ...project, ...pendingRef.current[project.id]?.updates })

  const storePending = useCallback(
    (id, entry) => {
      const next = { ...pendingRef.current }
      if (entry) next[id] = entry
      else delete next[id]
      pendingRef.current = next
      writePendingProgress(userId, next)
    },
    [userId],
  )

  // Sube lo pendiente de uno en uno, para que un valor antiguo nunca llegue
  // después de uno nuevo. Lo que falla se queda en la cola.
  const flush = useCallback(async () => {
    if (!userId || flushingRef.current) return
    flushingRef.current = true
    const failed = new Set()
    try {
      let next
      while ((next = Object.entries(pendingRef.current).find(([id]) => !failed.has(id)))) {
        const [id, entry] = next
        const slow = setTimeout(() => setUnsaved(id, true), SLOW_SAVE_MS)
        try {
          await updateProjectRow(id, entry.updates)
          for (const day of entry.activityDays) await recordCounterActivity(id, day)
          // Si ha llegado otro toque mientras tanto, la entrada es otra y
          // se vuelve a subir en la siguiente vuelta.
          if (pendingRef.current[id] === entry) {
            storePending(id, null)
            setUnsaved(id, false)
          }
        } catch (err) {
          console.error(err)
          failed.add(id)
          setUnsaved(id, true)
        } finally {
          clearTimeout(slow)
        }
      }
    } finally {
      flushingRef.current = false
    }
  }, [userId, storePending, setUnsaved])

  useEffect(() => {
    if (!userId) return
    let isMounted = true
    pendingRef.current = readPendingProgress(userId)
    setUnsavedIds(new Set())
    setLoading(true)
    setError(false)

    fetchProjects(userId)
      .then((data) => {
        if (!isMounted) return
        setProjects(data.map(withPending))
        flush()
      })
      .catch((err) => {
        console.error(err)
        if (isMounted) setError(true)
      })
      .finally(() => {
        if (isMounted) setLoading(false)
      })

    return () => {
      isMounted = false
    }
  }, [userId, reloadKey, flush])

  useEffect(() => {
    if (!userId) return
    const timer = setInterval(flush, RETRY_MS)
    window.addEventListener('online', flush)
    return () => {
      clearInterval(timer)
      window.removeEventListener('online', flush)
    }
  }, [userId, flush])

  const addProject = async (project) => {
    const inserted = await insertProject(userId, project)
    setProjects((prev) => [inserted, ...prev])
    return inserted
  }

  const updateProject = async (id, updates) => {
    const updated = await updateProjectRow(id, updates)
    setProjects((prev) => prev.map((p) => (p.id === id ? withPending(updated) : p)))
    return updated
  }

  // Para todo lo que escribe el contador (cuenta, tramo, cronómetro): se ve
  // al instante, queda en la cola local y se sube cuando se pueda.
  // `countsAsActivity` apunta hoy como día trabajado; `resetActivity`
  // descarta los días aún sin subir (al reiniciar).
  const saveProgress = (id, updates, { countsAsActivity = false, resetActivity = false } = {}) => {
    const previous = pendingRef.current[id]
    const days = new Set(resetActivity ? [] : previous?.activityDays)
    if (countsAsActivity) days.add(new Date().toISOString().slice(0, 10))
    storePending(id, {
      updates: { ...previous?.updates, ...updates },
      activityDays: [...days],
    })
    const now = new Date().toISOString()
    setProjects((prev) => prev.map((p) => (p.id === id ? { ...p, ...updates, lastActivityAt: now } : p)))
    flush()
  }

  const deleteProject = async (id) => {
    await deleteProjectRow(id)
    storePending(id, null)
    setProjects((prev) => prev.filter((p) => p.id !== id))
  }

  // Paso previo a borrar una categoría en uso (ver ProjectFormModal): mueve
  // todos sus proyectos a otra categoría de una vez. Actualiza el estado
  // local con las filas ya reasignadas que devuelve el update, en vez de
  // recalcular a mano — así P1/P2 reflejan la categoría nueva sin esperar
  // a un refetch.
  const reassignPieceType = async (fromPieceTypeId, toPieceTypeId) => {
    const updated = await reassignProjectsPieceType(userId, fromPieceTypeId, toPieceTypeId)
    const updatedById = new Map(updated.map((p) => [p.id, withPending(p)]))
    setProjects((prev) => prev.map((p) => updatedById.get(p.id) ?? p))
    return updated
  }

  const reload = () => setReloadKey((key) => key + 1)

  return {
    projects,
    addProject,
    updateProject,
    deleteProject,
    reassignPieceType,
    saveProgress,
    unsavedIds,
    loading,
    error,
    reload,
  }
}
