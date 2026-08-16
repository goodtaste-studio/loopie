import { useEffect, useState } from 'react'
import {
  fetchProjects,
  insertProject,
  updateProjectRow,
  deleteProjectRow,
  reassignProjectsPieceType,
} from '../lib/api/projects'

export function useProjects(userId) {
  const [projects, setProjects] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!userId) return
    let isMounted = true

    fetchProjects(userId)
      .then((data) => {
        if (isMounted) setProjects(data)
      })
      .catch((error) => console.error(error))
      .finally(() => {
        if (isMounted) setLoading(false)
      })

    return () => {
      isMounted = false
    }
  }, [userId])

  const addProject = async (project) => {
    const inserted = await insertProject(userId, project)
    setProjects((prev) => [inserted, ...prev])
    return inserted
  }

  const updateProject = async (id, updates) => {
    const updated = await updateProjectRow(id, updates)
    setProjects((prev) => prev.map((p) => (p.id === id ? updated : p)))
    return updated
  }

  const deleteProject = async (id) => {
    await deleteProjectRow(id)
    setProjects((prev) => prev.filter((p) => p.id !== id))
  }

  // Paso previo a borrar una categoría en uso (ver ProjectFormModal): mueve
  // todos sus proyectos a otra categoría de una vez. Actualiza el estado
  // local con las filas ya reasignadas que devuelve el update, en vez de
  // recalcular a mano — así P1/P2 reflejan la categoría nueva sin esperar
  // a un refetch.
  const reassignPieceType = async (fromPieceTypeId, toPieceTypeId) => {
    const updated = await reassignProjectsPieceType(userId, fromPieceTypeId, toPieceTypeId)
    const updatedById = new Map(updated.map((p) => [p.id, p]))
    setProjects((prev) => prev.map((p) => updatedById.get(p.id) ?? p))
    return updated
  }

  return { projects, addProject, updateProject, deleteProject, reassignPieceType, loading }
}
