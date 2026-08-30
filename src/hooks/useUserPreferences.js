import { useEffect, useState } from 'react'
import { fetchTimerEnabled, setTimerEnabled as setTimerEnabledRow } from '../lib/api/userPreferences'

export function useUserPreferences(userId) {
  const [timerEnabled, setTimerEnabledState] = useState(false)

  useEffect(() => {
    if (!userId) return
    let isMounted = true
    fetchTimerEnabled(userId)
      .then((value) => {
        if (isMounted) setTimerEnabledState(value)
      })
      .catch(console.error)
    return () => {
      isMounted = false
    }
  }, [userId])

  const setTimerEnabled = (value) => {
    setTimerEnabledState(value)
    setTimerEnabledRow(userId, value).catch(console.error)
  }

  return { timerEnabled, setTimerEnabled }
}
