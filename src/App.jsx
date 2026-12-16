import { useEffect, useState } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import LoadError from './components/LoadError'
import ProjectsPage from './pages/ProjectsPage'
import ProjectDetailPage from './pages/ProjectDetailPage'
import DiaryPage from './pages/DiaryPage'
import MaterialsPage from './pages/MaterialsPage'
import CounterPage from './pages/CounterPage'
import LoginPage from './pages/LoginPage'
import RegisterPage from './pages/RegisterPage'
import SuccessPage from './pages/SuccessPage'
import ForgotPasswordPage from './pages/ForgotPasswordPage'
import ResetPasswordPage from './pages/ResetPasswordPage'
import AccountPage from './pages/AccountPage'
import ChangePasswordPage from './pages/ChangePasswordPage'
import CategoriesSettingsPage from './pages/CategoriesSettingsPage'
import SettingsHubPage from './pages/SettingsHubPage'
import PreferencesPage from './pages/PreferencesPage'
import WelcomeChoicePage from './pages/WelcomeChoicePage'
import { useAuth } from './hooks/useAuth'
import { usePieceTypes } from './hooks/usePieceTypes'
import { useProjects } from './hooks/useProjects'
import { useUserPreferences } from './hooks/useUserPreferences'
import { hasMadeOnboardingChoice } from './lib/onboardingChoice'

function CenteredMessage({ children }) {
  return (
    <div className="brand-v2 flex min-h-screen flex-col items-center justify-center gap-5 bg-bone px-4 text-center">
      <span className="font-signature text-[33px] font-semibold leading-none tracking-[-0.02em] text-ink">
        loopie
      </span>
      <span className="h-9 w-9 shrink-0 animate-spin rounded-full border-[3px] border-ink/30 border-t-ink" />
      {children && <p className="font-ui text-sm text-ink/60">{children}</p>}
    </div>
  )
}

// Loopie es "guest-first": llegar sin sesión NUNCA debe forzar la pantalla
// de Login. En el arranque verdaderamente nuevo de una instalación (sin
// sesión previa, ni siquiera de invitado) se para una vez en
// WelcomeChoicePage a que la usuaria elija consciente entre invitada/
// crear cuenta/iniciar sesión — "continuar sin cuenta" sigue siendo la
// opción de mayor peso ahí. Una vez elegida cualquiera de las tres (ver
// onboardingChoice.js), o si ya existía cualquier sesión previa, este
// paso se salta para siempre en ese dispositivo y se cae al
// auto-arranque de sesión anónima de toda la vida. Deliberadamente NO se
// usa a nivel global de <App>: solo envuelve las rutas que de verdad
// necesitan una sesión para renderizar (lista y detalle de proyecto) —
// /login, /registro y /exito deben quedar libres de este auto-arranque y
// de la pantalla de decisión, o perderían sentido como pantallas a las
// que se navega explícitamente.
function RequireSession({ auth, children }) {
  const { userId, loading, continueAsGuest } = auth
  const [starting, setStarting] = useState(false)
  const [startFailed, setStartFailed] = useState(false)
  const [showChoice, setShowChoice] = useState(() => !hasMadeOnboardingChoice())

  useEffect(() => {
    if (!loading && !userId && !starting && !startFailed && !showChoice) {
      setStarting(true)
      continueAsGuest()
        .catch((error) => {
          console.error(error)
          setStartFailed(true)
        })
        .finally(() => setStarting(false))
    }
  }, [loading, userId, starting, startFailed, showChoice, continueAsGuest])

  if (loading) {
    return <CenteredMessage>Cargando...</CenteredMessage>
  }

  if (!userId && showChoice) {
    return (
      <WelcomeChoicePage
        onContinueGuest={continueAsGuest}
        onChoiceMade={() => setShowChoice(false)}
      />
    )
  }

  if (!userId && startFailed) {
    return (
      <LoadError fullScreen message="No hemos podido entrar" onRetry={() => setStartFailed(false)} />
    )
  }

  if (!userId) {
    return <CenteredMessage>Cargando...</CenteredMessage>
  }
  return children
}

function App() {
  const auth = useAuth()
  const { userId, isAnonymous, loading: authLoading } = auth
  const {
    pieceTypes,
    addPieceType,
    removePieceType,
    updatePieceTypeColor,
    loading: pieceTypesLoading,
    error: pieceTypesError,
    reload: reloadPieceTypes,
  } = usePieceTypes(userId)
  const {
    projects,
    addProject,
    updateProject,
    deleteProject,
    reassignPieceType,
    saveProgress,
    unsavedIds,
    loading: projectsLoading,
    error: projectsError,
    reload: reloadProjects,
  } = useProjects(userId)
  const { timerEnabled, setTimerEnabled } = useUserPreferences(userId)

  if (authLoading) {
    return <CenteredMessage>Cargando...</CenteredMessage>
  }

  const dataLoading = pieceTypesLoading || projectsLoading
  const gate = (page) => {
    if (dataLoading) return <CenteredMessage>Cargando...</CenteredMessage>
    if (projectsError || pieceTypesError) {
      return (
        <LoadError
          fullScreen
          message="No hemos podido cargar tus proyectos"
          onRetry={() => {
            if (projectsError) reloadProjects()
            if (pieceTypesError) reloadPieceTypes()
          }}
        />
      )
    }
    return page
  }

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<LoginPage auth={auth} />} />
        <Route
          path="/registro"
          element={<RegisterPage auth={auth} projects={projects} />}
        />
        <Route
          path="/exito"
          element={
            !userId ? (
              <Navigate to="/" replace />
            ) : (
              <SuccessPage projects={projects} />
            )
          }
        />
        <Route
          path="/recuperar-contrasena"
          element={<ForgotPasswordPage auth={auth} />}
        />
        <Route
          path="/restablecer-contrasena"
          element={<ResetPasswordPage auth={auth} />}
        />
        <Route
          path="/"
          element={
            <RequireSession auth={auth}>
              {gate(
                <ProjectsPage
                  projects={projects}
                  onAddProject={addProject}
                  onUpdateProject={updateProject}
                  pieceTypes={pieceTypes}
                  onAddPieceType={addPieceType}
                  onRemovePieceType={removePieceType}
                  onUpdatePieceTypeColor={updatePieceTypeColor}
                  onReassignPieceType={reassignPieceType}
                  userId={userId}
                  isAnonymous={isAnonymous}
                />
              )}
            </RequireSession>
          }
        />
        <Route
          path="/proyectos/:id"
          element={
            <RequireSession auth={auth}>
              {gate(
                <ProjectDetailPage
                  projects={projects}
                  onAddProject={addProject}
                  onUpdateProject={updateProject}
                  onDeleteProject={deleteProject}
                  pieceTypes={pieceTypes}
                  onAddPieceType={addPieceType}
                  onRemovePieceType={removePieceType}
                  onUpdatePieceTypeColor={updatePieceTypeColor}
                  onReassignPieceType={reassignPieceType}
                  userId={userId}
                />
              )}
            </RequireSession>
          }
        />
        <Route
          path="/proyectos/:id/diario"
          element={
            <RequireSession auth={auth}>
              {gate(
                <DiaryPage projects={projects} userId={userId} />
              )}
            </RequireSession>
          }
        />
        <Route
          path="/proyectos/:id/materiales"
          element={
            <RequireSession auth={auth}>
              {gate(
                <MaterialsPage projects={projects} />
              )}
            </RequireSession>
          }
        />
        <Route
          path="/contador"
          element={
            <RequireSession auth={auth}>
              {gate(
                <CounterPage
                  projects={projects}
                  pieceTypes={pieceTypes}
                  userId={userId}
                  onSaveProgress={saveProgress}
                  unsavedIds={unsavedIds}
                  onAddProject={addProject}
                  onAddPieceType={addPieceType}
                  onRemovePieceType={removePieceType}
                  onUpdatePieceTypeColor={updatePieceTypeColor}
                  onReassignPieceType={reassignPieceType}
                  timerEnabled={timerEnabled}
                />
              )}
            </RequireSession>
          }
        />
        <Route
          path="/contador/:id"
          element={
            <RequireSession auth={auth}>
              {gate(
                <CounterPage
                  projects={projects}
                  pieceTypes={pieceTypes}
                  userId={userId}
                  onSaveProgress={saveProgress}
                  unsavedIds={unsavedIds}
                  onAddProject={addProject}
                  onAddPieceType={addPieceType}
                  onRemovePieceType={removePieceType}
                  onUpdatePieceTypeColor={updatePieceTypeColor}
                  onReassignPieceType={reassignPieceType}
                  timerEnabled={timerEnabled}
                />
              )}
            </RequireSession>
          }
        />
        <Route
          path="/ajustes"
          element={!userId ? <Navigate to="/login" replace /> : <SettingsHubPage />}
        />
        <Route
          path="/cuenta"
          element={
            !userId ? (
              <Navigate to="/login" replace />
            ) : (
              <AccountPage auth={auth} projectsCount={projects.length} />
            )
          }
        />
        <Route
          path="/cuenta/cambiar-contrasena"
          element={
            !userId ? <Navigate to="/login" replace /> : <ChangePasswordPage auth={auth} />
          }
        />
        <Route
          path="/ajustes/categorias"
          element={
            !userId ? (
              <Navigate to="/login" replace />
            ) : (
              <CategoriesSettingsPage
                pieceTypes={pieceTypes}
                onUpdatePieceTypeColor={updatePieceTypeColor}
              />
            )
          }
        />
        <Route
          path="/ajustes/preferencias"
          element={
            !userId ? (
              <Navigate to="/login" replace />
            ) : (
              <PreferencesPage timerEnabled={timerEnabled} onSetTimerEnabled={setTimerEnabled} />
            )
          }
        />
      </Routes>
    </BrowserRouter>
  )
}

export default App
