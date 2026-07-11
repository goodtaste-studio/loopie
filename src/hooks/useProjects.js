import { useEffect, useState } from 'react'
import {
  fetchProjects,
  insertProject,
  updateProjectRow,
  deleteProjectRow,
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

  return { projects, addProject, updateProject, deleteProject, loading }
}
