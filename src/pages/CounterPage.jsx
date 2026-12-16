import { useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { getCategoryColor } from '../data/pieceTypes'
import { fetchCounterSections, createCounterSection, renameCounterSection, deleteCounterSection, deleteCounterSections } from '../lib/api/counterSections'
import { deleteCounterActivityDays } from '../lib/api/counterActivity'
import { unitFor } from '../lib/plural'
import BottomNav from '../components/BottomNav'
import ProjectFormModal from '../components/ProjectFormModal'

// Borrador del Contador libre (P3 · estado 2): solo la cuenta persiste
// entre sesiones (no el historial de Deshacer, efímero como en el estado
// 1) — se retoma sola al volver al tab "Contador" mientras no haya ningún
// proyecto "en marcha". Con prefijo por userId para que un mismo
// dispositivo no mezcle el borrador de dos cuentas distintas.
const DRAFT_KEY_PREFIX = 'loopie:freeCounterDraft:'

function loadDraft(userId) {
  try {
    const raw = localStorage.getItem(DRAFT_KEY_PREFIX + userId)
    const n = raw != null ? parseInt(raw, 10) : NaN
    return Number.isFinite(n) && n >= 0 ? n : 0
  } catch {
    return 0
  }
}

function saveDraft(userId, value) {
  try {
    localStorage.setItem(DRAFT_KEY_PREFIX + userId, String(value))
  } catch {
    // localStorage no disponible (modo privado, cuota, etc.) — el borrador
    // simplemente no sobrevive a un refresh, no es un error fatal.
  }
}

function clearDraft(userId) {
  try {
    localStorage.removeItem(DRAFT_KEY_PREFIX + userId)
  } catch {
    // ver nota en saveDraft
  }
}

// `00:00` hasta la hora, `1:14:08` en h:mm:ss a partir de ahí — sin
// décimas (handoff "Loopie Cronometro y Preferencias").
function formatElapsed(totalSeconds) {
  const h = Math.floor(totalSeconds / 3600)
  const m = Math.floor((totalSeconds % 3600) / 60)
  const s = totalSeconds % 60
  const pad = (n) => String(n).padStart(2, '0')
  return h ? `${h}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`
}

// Copy en minúscula para el subtítulo del Contador ("Jersey · en marcha"),
// distinto del label de STATUS_V2 (chips de P1/P2, en mayúscula uppercase
// vía CSS y con otra voz — "En progreso"). Solo para esta pantalla.
const STATUS_WORD = {
  sin_empezar: 'sin empezar',
  en_progreso: 'en marcha',
  pausado: 'en pausa',
  terminado: 'terminado',
  abandonado: 'abandonado',
  archivado: 'archivado',
}

function BackIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" className="h-[18px] w-[18px]">
      <polyline points="15 5 8 12 15 19" />
    </svg>
  )
}

function HistoryIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-[18px] w-[18px]">
      <path d="M8 6h13" />
      <path d="M8 12h13" />
      <path d="M8 18h13" />
      <path d="M3 6h.01" />
      <path d="M3 12h.01" />
      <path d="M3 18h.01" />
    </svg>
  )
}

function UndoIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" className="h-[13px] w-[13px]">
      <path d="M9 7 4 12l5 5" />
      <path d="M4 12h11a5 5 0 0 1 0 10h-1" />
    </svg>
  )
}

function ResetIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" className="h-[13px] w-[13px]">
      <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
      <path d="M3 3v5h5" />
    </svg>
  )
}

function SaveIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-[15px] w-[15px]">
      <path d="M5 3h11l3 3v15l-7-4-7 4Z" />
      <path d="M9 3v6h6" />
    </svg>
  )
}

function CheckIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4">
      <polyline points="4 12 10 18 20 6" />
    </svg>
  )
}

// Mismo icono que "Empezar a contar" en P2 (sin_empezar) — diana/objetivo,
// coherente con la voz "cuenta a tu aire" del conteo libre.
function FreeIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-[13px] w-[13px]">
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 8.5v7" />
      <path d="M8.5 12h7" />
    </svg>
  )
}

function PencilIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-[13px] w-[13px]">
      <path d="M12 20h9" />
      <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4Z" />
    </svg>
  )
}

function TrashIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4">
      <path d="M3 6h18" />
      <path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
      <path d="m19 6-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
    </svg>
  )
}

function BookmarkIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5">
      <path d="M19 21 12 16l-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2Z" />
    </svg>
  )
}

function ChevronRightIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" className="h-[18px] w-[18px] shrink-0">
      <polyline points="9 5 16 12 9 19" />
    </svg>
  )
}

function PlayIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="h-[15px] w-[15px] text-ink-2">
      <path d="M8 5.5v13l11-6.5z" />
    </svg>
  )
}

function PauseBarsIcon() {
  return (
    <span className="flex shrink-0 gap-[3.5px]">
      <span className="h-[14px] w-1 rounded-[1.5px] bg-lime" />
      <span className="h-[14px] w-1 rounded-[1.5px] bg-lime" />
    </span>
  )
}

// Cronómetro por proyecto (handoff "Loopie Cronometro y Preferencias"):
// pastilla colgada bajo el número de fila, gated por la preferencia
// `timerEnabled` (Ajustes → Preferencias, apagada por defecto). Nace
// siempre pausada al entrar — nunca se reanuda sola, ni siquiera si el
// proyecto tenía tiempo corriendo cuando se salió la última vez, para
// que "aparece pausado, sin aviso" (handoff) sea literal.
//
// Mitigación de suspensión del dispositivo: cada tick recalcula el delta
// real contra el reloj de pared (no asume que pasó 1s exacto) y descarta
// saltos > 60s — así un móvil que se bloquea con la pantalla de Contador
// ya abierta (sin disparar visibilitychange, p. ej. el propio bloqueo de
// pantalla en algunos Android) no computa como tiempo trabajado real.
function ProjectCounter({ project, pieceTypes, onSaveProgress, unsaved, onBack, timerEnabled }) {
  const pieceType = pieceTypes.find((pt) => pt.id === project.pieceType)
  const categoryColor = getCategoryColor(pieceType)
  const accentBg = categoryColor ? categoryColor.bg : 'bg-ink'

  const [current, setCurrent] = useState(project.currentCount ?? 0)
  const [sectionStart, setSectionStart] = useState(project.sectionStart ?? 0)
  const [history, setHistory] = useState([])
  const [sections, setSections] = useState([])
  const [sectionsError, setSectionsError] = useState(false)
  const [sheetOpen, setSheetOpen] = useState(false)
  const [toast, setToast] = useState(null)
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false)
  const [editingSectionId, setEditingSectionId] = useState(null)
  const [editingName, setEditingName] = useState('')
  const [sectionDeleteConfirm, setSectionDeleteConfirm] = useState(null)
  const toastTimerRef = useRef(null)

  const [elapsedSecs, setElapsedSecs] = useState(project.timeSpentSeconds ?? 0)
  const [timerRunning, setTimerRunning] = useState(false)
  const runningRef = useRef(false)
  const elapsedSecsRef = useRef(elapsedSecs)
  const lastTickRef = useRef(null)
  const wakeLockRef = useRef(null)

  useEffect(() => {
    runningRef.current = timerRunning
  }, [timerRunning])

  useEffect(() => {
    elapsedSecsRef.current = elapsedSecs
  }, [elapsedSecs])

  useEffect(() => {
    setCurrent(project.currentCount ?? 0)
    setSectionStart(project.sectionStart ?? 0)
    setHistory([])
    setElapsedSecs(project.timeSpentSeconds ?? 0)
    setTimerRunning(false)
    loadSections()

    // Al cambiar de proyecto o salir de Contador: si el cronómetro seguía
    // corriendo, se guarda su acumulado antes de soltar — nunca debe
    // seguir corriendo en segundo plano acumulando tiempo falso.
    return () => {
      if (runningRef.current) {
        onSaveProgress(project.id, { timeSpentSeconds: elapsedSecsRef.current })
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [project.id])

  // Cifras del cronómetro: cada tick recalcula contra Date.now() (no
  // asume 1000ms exactos) y descarta saltos > 60s, para que una
  // suspensión del dispositivo con la pantalla todavía visible no sume
  // ese hueco como tiempo trabajado. Guarda un snapshot cada 20s mientras
  // corre, para no perder más que ese margen si la app se cierra sin
  // pasar por pausa/salida (crash, cierre forzado del SO).
  useEffect(() => {
    if (!timerRunning) return
    lastTickRef.current = Date.now()
    const tick = setInterval(() => {
      const now = Date.now()
      const delta = now - lastTickRef.current
      lastTickRef.current = now
      if (delta <= 60000) {
        setElapsedSecs((s) => s + Math.round(delta / 1000))
      }
    }, 1000)
    const save = setInterval(() => {
      onSaveProgress(project.id, { timeSpentSeconds: elapsedSecsRef.current })
    }, 20000)
    return () => {
      clearInterval(tick)
      clearInterval(save)
    }
    // onSaveProgress se recrea en cada render de App (no está memoizado) —
    // usar solo `timerRunning` como dependencia evita reiniciar los
    // intervalos (y perder precisión del tick) en cada +1/-1 mientras corre.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [timerRunning])

  const requestWakeLock = async () => {
    if (!('wakeLock' in navigator)) return
    try {
      wakeLockRef.current = await navigator.wakeLock.request('screen')
    } catch {
      // Degrada en silencio (batería baja, permiso denegado, etc.) — la
      // pantalla simplemente se bloqueará como hoy, sin aviso ni error.
    }
  }

  const releaseWakeLock = () => {
    wakeLockRef.current?.release().catch(() => {})
    wakeLockRef.current = null
  }

  // Wake Lock: pedido mientras Contador está abierto, sin representación
  // visual ni toggle propio (handoff). Independiente de `timerEnabled` —
  // aplica aunque el cronómetro esté apagado.
  useEffect(() => {
    requestWakeLock()
    return () => releaseWakeLock()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Pausa automática al perder visibilidad (cambio de app, bloqueo de
  // pantalla) — nunca se reanuda sola al volver. El navegador libera el
  // Wake Lock solo al ocultarse; al recuperar visibilidad hay que
  // volver a pedirlo explícitamente si seguimos en esta pantalla.
  useEffect(() => {
    const handleVisibility = () => {
      if (document.visibilityState === 'hidden') {
        pauseTimer()
      } else if (document.visibilityState === 'visible') {
        requestWakeLock()
      }
    }
    document.addEventListener('visibilitychange', handleVisibility)
    return () => document.removeEventListener('visibilitychange', handleVisibility)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const pauseTimer = () => {
    if (!runningRef.current) return
    onSaveProgress(project.id, { timeSpentSeconds: elapsedSecsRef.current })
    setTimerRunning(false)
  }

  const toggleTimer = () => {
    if (runningRef.current) {
      pauseTimer()
    } else {
      setTimerRunning(true)
    }
  }

  const showToast = (msg, isError = false) => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current)
    setToast({ msg, isError })
    toastTimerRef.current = setTimeout(() => setToast(null), isError ? 4000 : 2600)
  }

  const loadSections = () => {
    setSectionsError(false)
    fetchCounterSections(project.id)
      .then(setSections)
      .catch((error) => {
        console.error(error)
        setSectionsError(true)
      })
  }

  const hasTarget = Boolean(project.targetCount)
  const pct = hasTarget ? Math.min(100, Math.round((current / project.targetCount) * 100)) : 0
  const restante = hasTarget ? Math.max(0, project.targetCount - current) : 0
  const unit = project.unitLabel || 'fila'

  // Guardado implícito: cada +1/−1 se anota al momento, sin esperar
  // confirmación. Si no se puede subir, queda en el móvil y se reintenta
  // (ver useProjects.saveProgress).
  const persist = (updates) => {
    onSaveProgress(project.id, updates, { countsAsActivity: updates.currentCount !== undefined })
  }

  const inc = () => {
    setHistory((prev) => [...prev, { current, sectionStart }])
    const next = hasTarget ? Math.min(project.targetCount, current + 1) : current + 1
    setCurrent(next)
    persist({ currentCount: next })
  }

  const dec = () => {
    setHistory((prev) => [...prev, { current, sectionStart }])
    const next = Math.max(0, current - 1)
    setCurrent(next)
    persist({ currentCount: next })
  }

  const undo = () => {
    if (history.length === 0) return
    const last = history[history.length - 1]
    setHistory((prev) => prev.slice(0, -1))
    setCurrent(last.current)
    setSectionStart(last.sectionStart)
    persist({ currentCount: last.current, sectionStart: last.sectionStart })
  }

  // Reiniciar pone la cuenta y el cronómetro a 0 y borra las secciones y los
  // días trabajados. Esos borrados no se pueden recuperar, así que solo se
  // aplica si el servidor los confirma: sin red no se toca nada. La Meta
  // (targetCount) se mantiene, y el número sigue siendo deshacible.
  const confirmReset = async () => {
    setResetConfirmOpen(false)
    try {
      await Promise.all([deleteCounterSections(project.id), deleteCounterActivityDays(project.id)])
    } catch (error) {
      console.error(error)
      loadSections()
      showToast('No se pudo reiniciar. Revisa tu conexión.', true)
      return
    }
    setHistory((prev) => [...prev, { current, sectionStart }])
    setCurrent(0)
    setSectionStart(0)
    setSections([])
    setTimerRunning(false)
    setElapsedSecs(0)
    onSaveProgress(
      project.id,
      { currentCount: 0, sectionStart: 0, timeSpentSeconds: 0 },
      { resetActivity: true },
    )
    showToast('Contador y su historial reiniciados')
  }

  const saveSection = async () => {
    if (current <= sectionStart) {
      showToast('Cuenta algo antes de guardar el tramo')
      return
    }
    let created
    try {
      created = await createCounterSection(project.id, { from: sectionStart, to: current })
    } catch (error) {
      console.error(error)
      showToast('No se pudo guardar la sección. Revisa tu conexión.', true)
      return
    }
    setSections((prev) => [...prev, created])
    setSectionStart(current)
    persist({ sectionStart: current })
    showToast('Sección guardada')
  }

  const startRename = (sec) => {
    setEditingName(sec.name ?? '')
    setEditingSectionId(sec.id)
  }

  // Vacío/solo-espacios vuelve a null (mostrará el "Sección {n}" genérico
  // otra vez) en vez de guardar una cadena vacía como si fuera un nombre.
  const saveRename = (sec) => {
    const trimmed = editingName.trim()
    const nextName = trimmed || null
    setEditingSectionId(null)
    if (nextName === (sec.name ?? null)) return
    setSections((prev) => prev.map((s) => (s.id === sec.id ? { ...s, name: nextName } : s)))
    renameCounterSection(sec.id, nextName).catch((error) => {
      console.error(error)
      setSections((prev) => prev.map((s) => (s.id === sec.id ? { ...s, name: sec.name } : s)))
      showToast('No se pudo cambiar el nombre. Revisa tu conexión.', true)
    })
  }

  const confirmDeleteSection = async () => {
    if (!sectionDeleteConfirm) return
    const { id } = sectionDeleteConfirm
    setSectionDeleteConfirm(null)
    try {
      await deleteCounterSection(id)
    } catch (error) {
      console.error(error)
      showToast('No se pudo eliminar la sección. Revisa tu conexión.', true)
      return
    }
    setSections((prev) => prev.filter((s) => s.id !== id))
    showToast('Sección eliminada')
  }

  const sectionsCount = sections.length
  const summary = sectionsCount
    ? `${sectionsCount} ${sectionsCount === 1 ? 'sección guardada' : 'secciones guardadas'} · toca para ver`
    : sectionsError
      ? 'No se pudieron cargar las secciones'
      : 'Guarda un tramo cuando termines una parte'

  return (
    <div className="brand-v2 relative flex min-h-screen flex-col overflow-hidden bg-bone">
      <div className="flex shrink-0 items-center justify-between px-5 pt-4">
        <button
          type="button"
          onClick={onBack}
          aria-label="Volver"
          className="flex h-[38px] w-[38px] items-center justify-center rounded-xl bg-ink/[0.06] text-ink"
        >
          <BackIcon />
        </button>
        <div className="flex min-w-0 flex-1 flex-col items-center gap-[3px] px-2 text-center">
          <span className="min-w-0 truncate font-journal text-base font-semibold text-ink">{project.name}</span>
          <span className="inline-flex items-center gap-1.5 font-ui text-[9px] font-bold uppercase tracking-[0.14em] text-[#7A736A]">
            <span className="h-[5px] w-[5px] shrink-0 rounded-full bg-[#7A736A]" />
            {pieceType?.label ? `${pieceType.label} · ` : ''}
            {STATUS_WORD[project.status] ?? project.status}
          </span>
        </div>
        <button
          type="button"
          onClick={() => setSheetOpen(true)}
          aria-label="Historial de secciones"
          className="relative flex h-[38px] w-[38px] items-center justify-center rounded-xl bg-ink/[0.06] text-ink"
        >
          <HistoryIcon />
          {sectionsCount > 0 && (
            <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-ink px-1 font-ui text-[9px] font-bold text-lime">
              {sectionsCount}
            </span>
          )}
        </button>
      </div>

      {unsaved && (
        <p role="status" className="mx-auto mt-3 shrink-0 rounded-full bg-danger/10 px-4 py-2 font-ui text-[12px] font-bold text-danger-deep">
          Sin guardar · se reintentará solo
        </p>
      )}

      <div className="flex min-h-0 flex-1 flex-col items-center justify-center px-8">
        <div className="font-ui text-[11px] uppercase tracking-[0.42em] text-ink-3">{unit}</div>
        <div key={current} className="animate-counter-pop my-1 font-journal text-[150px] font-medium leading-[0.86] tracking-[-0.03em] text-ink">
          {current}
        </div>
        {timerEnabled && (
          <button
            type="button"
            onClick={toggleTimer}
            aria-label={timerRunning ? 'Pausar cronómetro' : 'Iniciar cronómetro'}
            className={`mt-[26px] flex h-[46px] items-center gap-[11px] rounded-full pl-4 pr-5 transition active:scale-[0.97] ${
              timerRunning ? 'bg-ink' : 'border-[1.5px] border-ink/20 bg-transparent'
            }`}
          >
            {timerRunning ? <PauseBarsIcon /> : <PlayIcon />}
            <span
              className={`font-ui text-[19px] font-medium tracking-[0.01em] [font-variant-numeric:tabular-nums] ${
                timerRunning ? 'text-lime' : 'text-ink-2'
              }`}
            >
              {formatElapsed(elapsedSecs)}
            </span>
          </button>
        )}
        {hasTarget && (
          <>
            <div className="font-journal text-[19px] italic text-muted">
              de {project.targetCount} {unitFor(project.targetCount, unit)}
            </div>
            <div className="my-[22px] h-[5px] w-[220px] overflow-hidden rounded-[4px] bg-ink/10">
              <div
                className="h-full rounded-[4px] bg-ink transition-[width] duration-300"
                style={{ width: `${pct}%` }}
              />
            </div>
            <div className="font-ui text-xs text-ink-2">
              <b className="font-bold text-ink">{pct}%</b> · {restante === 1 ? 'queda' : 'quedan'} {restante} {unitFor(restante, unit)}
            </div>
          </>
        )}
      </div>

      <div className="flex shrink-0 items-center gap-3.5 px-[22px] pb-3 pt-[18px]">
        <button
          type="button"
          onClick={dec}
          aria-label={`Restar 1 ${unit}`}
          className="flex h-[70px] w-[70px] shrink-0 flex-col items-center justify-center rounded-[22px] border-[1.5px] border-ink/[0.18] bg-surface shadow-[0_3px_10px_rgba(58,52,46,0.06)] transition active:scale-[0.96]"
        >
          <span className="font-journal text-[26px] font-semibold leading-[0.7] text-ink">−1</span>
        </button>
        <button
          type="button"
          onClick={inc}
          aria-label={`Sumar 1 ${unit}`}
          className="flex h-[70px] flex-1 items-center justify-center gap-3.5 rounded-[22px] bg-ink shadow-[0_10px_26px_rgba(58,52,46,0.28)] transition active:scale-[0.98]"
        >
          <span className="font-journal text-[42px] font-semibold leading-[0.7] text-lime">+1</span>
        </button>
      </div>

      <div className="flex shrink-0 items-center justify-center gap-2 font-ui text-[12.5px] font-medium text-ink-secondary">
        <button
          type="button"
          onClick={undo}
          className={`inline-flex min-h-11 items-center gap-1.5 px-3 transition-opacity duration-200 ${history.length ? 'opacity-100' : 'opacity-30'}`}
        >
          <UndoIcon />
          Deshacer
        </button>
        <span className="opacity-50">·</span>
        <button type="button" onClick={() => setResetConfirmOpen(true)} className="inline-flex min-h-11 items-center gap-1.5 px-3">
          <ResetIcon />
          Reiniciar
        </button>
      </div>

      <div className="shrink-0 px-[22px] pb-[22px]">
        <button
          type="button"
          onClick={saveSection}
          className="flex w-full items-center justify-center gap-[9px] rounded-2xl border-[1.5px] border-ink/[0.18] py-[13px] font-ui text-[12.5px] font-bold uppercase tracking-[0.06em] text-ink transition active:scale-[0.98]"
        >
          <SaveIcon />
          Guardar sección
        </button>
        <button
          type="button"
          onClick={() => setSheetOpen(true)}
          className="mt-2.5 block w-full text-center font-ui text-[10.5px] text-ink-3"
        >
          {summary}
        </button>
      </div>

      {toast && (
        <div className="animate-counter-toast fixed bottom-[210px] left-1/2 z-[80] flex w-max max-w-[calc(100%-32px)] -translate-x-1/2 items-center gap-3 rounded-2xl bg-ink px-[17px] py-[13px] font-ui text-[13px] text-[#F3EFE4] shadow-[0_12px_30px_rgba(58,52,46,0.32)]">
          {toast.isError ? <span aria-hidden="true" className="font-bold text-lime">!</span> : <CheckIcon />}
          {toast.msg}
        </div>
      )}

      {sheetOpen && (
        <div className="fixed inset-0 z-[70]">
          <div className="absolute inset-0 bg-ink/40" onClick={() => setSheetOpen(false)} />
          <div className="animate-counter-sheet absolute inset-x-0 bottom-0 max-h-[80%] overflow-y-auto rounded-t-[26px] bg-bone px-[22px] pb-7 pt-2.5 shadow-[0_-12px_40px_rgba(58,52,46,0.25)]">
            <div className="mx-auto mb-4 h-[5px] w-10 rounded-full bg-ink/[0.18]" />
            <div className="mb-4 flex items-baseline justify-between gap-3">
              <span className="font-journal text-[22px] font-semibold text-ink">Secciones</span>
              <span className="min-w-0 truncate font-ui text-[11px] text-ink-2">{project.name}</span>
            </div>

            <div className="mb-3 flex items-center gap-[13px] rounded-2xl border-[1.5px] border-dashed border-ink/[0.18] bg-surface p-[14px_16px]">
              <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${categoryColor ? categoryColor.tag : 'bg-ink/10'}`}>
                <span className={`h-[9px] w-[9px] rounded-full ${accentBg}`} />
              </span>
              <div className="min-w-0 flex-1">
                <div className="font-ui text-[9.5px] uppercase tracking-[0.12em] text-ink-2">En curso</div>
                <div className="font-journal text-[17px] font-semibold text-ink">
                  {sectionStart}–{current}
                </div>
              </div>
              <span className="shrink-0 font-journal text-xl font-semibold text-ink">
                +{Math.max(0, current - sectionStart)}
              </span>
            </div>

            {sectionsError ? (
              <div role="alert" className="py-[18px] text-center">
                <p className="font-journal text-[15px] italic text-ink-secondary">No se pudieron cargar las secciones</p>
                <button type="button" onClick={loadSections} className="min-h-11 px-3 font-ui text-[13px] font-bold text-ink underline">
                  Reintentar
                </button>
              </div>
            ) : sections.length === 0 ? (
              <p className="py-[18px] text-center font-journal text-[15px] italic text-muted">
                Aún no has guardado ninguna sección
              </p>
            ) : (
              <ul>
                {[...sections].reverse().map((sec, i) => {
                  const n = sections.length - i
                  return (
                    <li
                      key={sec.id}
                      className="mb-2.5 flex items-center gap-[13px] rounded-2xl bg-surface p-[14px_16px] shadow-[0_3px_12px_rgba(58,52,46,0.05)]"
                    >
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-ink/[0.06] font-journal text-base font-semibold text-ink">
                        {n}
                      </span>
                      <div className="min-w-0 flex-1">
                        {editingSectionId === sec.id ? (
                          <input
                            type="text"
                            autoFocus
                            value={editingName}
                            onChange={(event) => setEditingName(event.target.value)}
                            onBlur={() => saveRename(sec)}
                            onKeyDown={(event) => {
                              if (event.key === 'Enter') event.currentTarget.blur()
                              if (event.key === 'Escape') setEditingSectionId(null)
                            }}
                            placeholder={`Sección ${n}`}
                            className="-my-0.5 w-full border-b border-ink/25 bg-transparent font-ui text-[9.5px] uppercase tracking-[0.12em] text-ink outline-none"
                          />
                        ) : (
                          <button
                            type="button"
                            onClick={() => startRename(sec)}
                            className="inline-flex items-center gap-1 font-ui text-[9.5px] uppercase tracking-[0.12em] text-ink-2"
                          >
                            {sec.name || `Sección ${n}`}
                            <PencilIcon />
                          </button>
                        )}
                        <div className="font-journal text-[17px] font-semibold text-ink">
                          {sec.from}–{sec.to}
                        </div>
                      </div>
                      <span className="shrink-0 font-journal text-xl font-semibold text-ink">+{sec.to - sec.from}</span>
                      <button
                        type="button"
                        onClick={() => setSectionDeleteConfirm(sec)}
                        aria-label="Eliminar sección"
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-ink-3 transition hover:bg-danger/10 hover:text-danger"
                      >
                        <TrashIcon />
                      </button>
                    </li>
                  )
                })}
              </ul>
            )}

            <button
              type="button"
              onClick={saveSection}
              className="mt-2 flex w-full items-center justify-center gap-2 rounded-2xl bg-ink py-[15px] font-ui text-sm font-bold text-lime transition active:scale-[0.98]"
            >
              Guardar sección actual
            </button>
          </div>
        </div>
      )}

      {sectionDeleteConfirm && (
        <div
          className="fixed inset-0 z-[80] flex items-center justify-center bg-ink/40 p-4"
          onClick={() => setSectionDeleteConfirm(null)}
        >
          <div
            className="w-full max-w-[320px] rounded-2xl bg-bone p-5 text-center shadow-xl"
            onClick={(event) => event.stopPropagation()}
          >
            <p className="font-journal text-lg font-semibold text-ink">¿Eliminar esta sección?</p>
            <p className="mt-1.5 font-ui text-sm text-ink-2">
              Se perderá el tramo {sectionDeleteConfirm.from}–{sectionDeleteConfirm.to}
              {sectionDeleteConfirm.name ? ` ("${sectionDeleteConfirm.name}")` : ''}. Esta acción
              no se puede deshacer.
            </p>
            <div className="mt-5 flex flex-col gap-2">
              <button
                type="button"
                onClick={confirmDeleteSection}
                className="rounded-full bg-danger py-2.5 font-ui text-sm font-bold text-bone transition active:scale-[0.98]"
              >
                Sí, eliminar
              </button>
              <button
                type="button"
                onClick={() => setSectionDeleteConfirm(null)}
                className="py-2 font-ui text-sm font-medium text-ink-2"
              >
                Cancelar
              </button>
            </div>
          </div>
        </div>
      )}

      {resetConfirmOpen && (
        <div
          className="fixed inset-0 z-[80] flex items-center justify-center bg-ink/40 p-4"
          onClick={() => setResetConfirmOpen(false)}
        >
          <div
            className="w-full max-w-[320px] rounded-2xl bg-bone p-5 text-center shadow-xl"
            onClick={(event) => event.stopPropagation()}
          >
            <p className="font-journal text-lg font-semibold text-ink">¿Reiniciar el contador a 0?</p>
            <p className="mt-1.5 font-ui text-sm text-ink-2">
              El contador pasará de {current} {unitFor(current, unit)} a 0 y se borrarán las secciones
              guardadas{timerEnabled ? ', el historial de días trabajados y el tiempo del cronómetro' : ' y el historial de días trabajados'} de
              este proyecto. Esta acción no se puede deshacer.
            </p>
            <div className="mt-5 flex flex-col gap-2">
              <button
                type="button"
                onClick={confirmReset}
                className="rounded-full bg-ink py-2.5 font-ui text-sm font-bold text-lime transition active:scale-[0.98]"
              >
                Sí, reiniciar
              </button>
              <button
                type="button"
                onClick={() => setResetConfirmOpen(false)}
                className="py-2 font-ui text-sm font-medium text-ink-2"
              >
                Cancelar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

function FreeCounter({ userId, projects, pieceTypes, onAddProject, onAddPieceType, onRemovePieceType, onUpdatePieceTypeColor, onReassignPieceType, navigate }) {
  const [current, setCurrent] = useState(() => loadDraft(userId))
  const [history, setHistory] = useState([])
  const [toast, setToast] = useState(null)
  const [saveOpen, setSaveOpen] = useState(false)
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false)
  const toastTimerRef = useRef(null)

  const showToast = (msg) => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current)
    setToast(msg)
    toastTimerRef.current = setTimeout(() => setToast(null), 2600)
  }

  const inc = () => {
    setHistory((prev) => [...prev, current])
    const next = current + 1
    setCurrent(next)
    saveDraft(userId, next)
  }

  const dec = () => {
    setHistory((prev) => [...prev, current])
    const next = Math.max(0, current - 1)
    setCurrent(next)
    saveDraft(userId, next)
  }

  const undo = () => {
    if (history.length === 0) return
    const last = history[history.length - 1]
    setHistory((prev) => prev.slice(0, -1))
    setCurrent(last)
    saveDraft(userId, last)
  }

  const confirmReset = () => {
    setHistory((prev) => [...prev, current])
    setResetConfirmOpen(false)
    setCurrent(0)
    saveDraft(userId, 0)
    showToast('Contador reiniciado a 0')
  }

  const handleCreateProject = async (payload) => {
    const created = await onAddProject(payload)
    clearDraft(userId)
    setSaveOpen(false)
    navigate(`/contador/${created.id}`)
  }

  return (
    <div className="brand-v2 relative flex min-h-screen flex-col bg-bone">
      <div className="flex shrink-0 items-center justify-center px-5 pt-4">
        <span className="inline-flex items-center gap-2 rounded-full bg-ink/[0.06] px-3.5 py-[7px] font-ui text-[10px] font-bold uppercase tracking-[0.16em] text-ink-2">
          <FreeIcon />
          Conteo libre
        </span>
      </div>

      <div className="flex min-h-0 flex-1 flex-col items-center justify-center px-8">
        <div className="font-ui text-[11px] uppercase tracking-[0.42em] text-ink-3">fila</div>
        <div key={current} className="animate-counter-pop my-1 mb-2.5 font-journal text-[164px] font-medium leading-[0.86] tracking-[-0.03em] text-ink">
          {current}
        </div>
        <p className="max-w-[250px] text-center font-journal text-[18px] italic leading-[1.35] text-muted">
          Sin proyecto todavía — cuenta a tu aire
        </p>
      </div>

      <button
        type="button"
        onClick={() => setSaveOpen(true)}
        className="mx-[22px] mb-1 flex shrink-0 items-center gap-3.5 rounded-[20px] bg-surface p-4 text-left shadow-[0_4px_16px_rgba(58,52,46,0.08)] transition active:scale-[0.98]"
      >
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[13px] bg-lime text-ink">
          <BookmarkIcon />
        </span>
        <div className="min-w-0 flex-1">
          <div className="font-journal text-[17px] font-semibold leading-tight text-ink">Guardar como proyecto</div>
          <div className="mt-0.5 font-ui text-[11.5px] text-ink-2">Ponle nombre y objetivo cuando quieras</div>
        </div>
        <span className="text-muted">
          <ChevronRightIcon />
        </span>
      </button>

      <div className="flex shrink-0 items-center gap-3.5 px-[22px] pb-2.5 pt-3.5">
        <button
          type="button"
          onClick={dec}
          aria-label="Restar 1 fila"
          className="flex h-[70px] w-[70px] shrink-0 flex-col items-center justify-center rounded-[22px] border-[1.5px] border-ink/[0.18] bg-surface shadow-[0_3px_10px_rgba(58,52,46,0.06)] transition active:scale-[0.96]"
        >
          <span className="font-ui text-[30px] font-bold leading-[0.7] text-ink">−</span>
          <span className="mt-[5px] font-ui text-[8px] uppercase tracking-[0.1em] text-ink-2">1 fila</span>
        </button>
        <button
          type="button"
          onClick={inc}
          aria-label="Sumar 1 fila"
          className="flex h-[70px] flex-1 items-center justify-center gap-3.5 rounded-[22px] bg-ink shadow-[0_10px_26px_rgba(58,52,46,0.28)] transition active:scale-[0.98]"
        >
          <span className="font-journal text-[42px] font-semibold leading-[0.7] text-lime">+1</span>
          <span className="font-ui text-[11px] uppercase tracking-[0.18em] text-lime/[0.82]">fila</span>
        </button>
      </div>

      <div className="flex shrink-0 items-center justify-center gap-2 pb-1 font-ui text-[12.5px] font-medium text-ink-secondary">
        <button
          type="button"
          onClick={undo}
          className={`inline-flex min-h-11 items-center gap-1.5 px-3 transition-opacity duration-200 ${history.length ? 'opacity-100' : 'opacity-30'}`}
        >
          <UndoIcon />
          Deshacer
        </button>
        <span className="opacity-50">·</span>
        <button type="button" onClick={() => setResetConfirmOpen(true)} className="inline-flex min-h-11 items-center gap-1.5 px-3">
          <ResetIcon />
          Reiniciar
        </button>
      </div>

      <BottomNav active="contador" />

      {toast && (
        <div className="animate-counter-toast fixed bottom-[240px] left-1/2 z-[60] flex -translate-x-1/2 items-center gap-3 whitespace-nowrap rounded-2xl bg-ink px-[17px] py-[13px] font-ui text-[13px] text-[#F3EFE4] shadow-[0_12px_30px_rgba(58,52,46,0.32)]">
          <CheckIcon />
          {toast}
        </div>
      )}

      <ProjectFormModal
        open={saveOpen}
        onClose={() => setSaveOpen(false)}
        onSave={handleCreateProject}
        project={null}
        userId={userId}
        pieceTypes={pieceTypes}
        onAddPieceType={onAddPieceType}
        onRemovePieceType={onRemovePieceType}
        onUpdatePieceTypeColor={onUpdatePieceTypeColor}
        onReassignPieceType={onReassignPieceType}
        projects={projects}
        startFromCount={current}
      />

      {resetConfirmOpen && (
        <div
          className="fixed inset-0 z-[80] flex items-center justify-center bg-ink/40 p-4"
          onClick={() => setResetConfirmOpen(false)}
        >
          <div
            className="w-full max-w-[320px] rounded-2xl bg-bone p-5 text-center shadow-xl"
            onClick={(event) => event.stopPropagation()}
          >
            <p className="font-journal text-lg font-semibold text-ink">¿Reiniciar el contador a 0?</p>
            <p className="mt-1.5 font-ui text-sm text-ink-2">
              {current > 0
                ? `El contador pasará de ${current} ${unitFor(current, 'fila')} a 0. Puedes deshacerlo después con "Deshacer".`
                : 'El contador ya está en 0.'}
            </p>
            <div className="mt-5 flex flex-col gap-2">
              <button
                type="button"
                onClick={confirmReset}
                className="rounded-full bg-ink py-2.5 font-ui text-sm font-bold text-lime transition active:scale-[0.98]"
              >
                Sí, reiniciar
              </button>
              <button
                type="button"
                onClick={() => setResetConfirmOpen(false)}
                className="py-2 font-ui text-sm font-medium text-ink-2"
              >
                Cancelar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

function CounterPage({
  projects,
  pieceTypes,
  userId,
  onSaveProgress,
  unsavedIds,
  onAddProject,
  onAddPieceType,
  onRemovePieceType,
  onUpdatePieceTypeColor,
  onReassignPieceType,
  timerEnabled,
}) {
  const { id } = useParams()
  const navigate = useNavigate()

  const project = id
    ? projects.find((p) => p.id === id)
    : [...projects]
        .filter((p) => p.status === 'en_progreso')
        .sort((a, b) => new Date(b.lastActivityAt) - new Date(a.lastActivityAt))[0]

  if (id && !project) {
    return (
      <div className="brand-v2 flex min-h-screen flex-col items-center justify-center gap-3 bg-bone px-4 text-center">
        <p className="text-ink/60">No se encontró el proyecto.</p>
        <button type="button" onClick={() => navigate('/')} className="text-sm font-bold text-cobalt hover:underline">
          Volver a mis proyectos
        </button>
      </div>
    )
  }

  if (!project) {
    return (
      <FreeCounter
        userId={userId}
        projects={projects}
        pieceTypes={pieceTypes}
        onAddProject={onAddProject}
        onAddPieceType={onAddPieceType}
        onRemovePieceType={onRemovePieceType}
        onUpdatePieceTypeColor={onUpdatePieceTypeColor}
        onReassignPieceType={onReassignPieceType}
        navigate={navigate}
      />
    )
  }

  return (
    <ProjectCounter
      project={project}
      pieceTypes={pieceTypes}
      onSaveProgress={onSaveProgress}
      unsaved={unsavedIds.has(project.id)}
      onBack={() => navigate(id ? `/proyectos/${id}` : '/')}
      timerEnabled={timerEnabled}
    />
  )
}

export default CounterPage
