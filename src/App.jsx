import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import ProjectsPage from './pages/ProjectsPage'
import ProjectDetailPage from './pages/ProjectDetailPage'
import LoginPage from './pages/LoginPage'
import RegisterPage from './pages/RegisterPage'
import ForgotPasswordPage from './pages/ForgotPasswordPage'
import ResetPasswordPage from './pages/ResetPasswordPage'
import AccountPage from './pages/AccountPage'
import { useAuth } from './hooks/useAuth'
import { usePieceTypes } from './hooks/usePieceTypes'
import { useProjects } from './hooks/useProjects'

function CenteredMessage({ children }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-cream px-4 text-center">
      <p className="text-sm text-ink/60">{children}</p>
    </div>
  )
}

function App() {
  const auth = useAuth()
  const { userId, isAnonymous, email, loading: authLoading } = auth
  const { pieceTypes, addPieceType, removePieceType, loading: pieceTypesLoading } =
    usePieceTypes(userId)
  const {
    projects,
    addProject,
    updateProject,
    deleteProject,
    loading: projectsLoading,
  } = useProjects(userId)

  if (authLoading) {
    return <CenteredMessage>Cargando...</CenteredMessage>
  }

  const dataLoading = pieceTypesLoading || projectsLoading

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<LoginPage auth={auth} />} />
        <Route path="/registro" element={<RegisterPage auth={auth} />} />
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
            !userId ? (
              <Navigate to="/login" replace />
            ) : dataLoading ? (
              <CenteredMessage>Cargando...</CenteredMessage>
            ) : (
              <ProjectsPage
                projects={projects}
                onAddProject={addProject}
                pieceTypes={pieceTypes}
                onAddPieceType={addPieceType}
                onRemovePieceType={removePieceType}
                userId={userId}
                isAnonymous={isAnonymous}
                email={email}
              />
            )
          }
        />
        <Route
          path="/proyectos/:id"
          element={
            !userId ? (
              <Navigate to="/login" replace />
            ) : dataLoading ? (
              <CenteredMessage>Cargando...</CenteredMessage>
            ) : (
              <ProjectDetailPage
                projects={projects}
                onUpdateProject={updateProject}
                onDeleteProject={deleteProject}
                pieceTypes={pieceTypes}
                onAddPieceType={addPieceType}
                onRemovePieceType={removePieceType}
                userId={userId}
              />
            )
          }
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
      </Routes>
    </BrowserRouter>
  )
}

export default App
