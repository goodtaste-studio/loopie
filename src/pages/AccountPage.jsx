import { useState } from 'react'
import { createPortal } from 'react-dom'
import { Link, useNavigate } from 'react-router-dom'
import BottomNav from '../components/BottomNav'

function LockIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5 shrink-0">
      <rect x="4" y="10.5" width="16" height="10" rx="2.5" />
      <path d="M8 10.5V7.5a4 4 0 0 1 8 0v3" />
    </svg>
  )
}

function LogoutIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5 shrink-0">
      <path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3" />
      <polyline points="10 8 5 12 10 16" />
      <line x1="5" y1="12" x2="16" y2="12" />
    </svg>
  )
}

function TrashIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-[18px] w-[18px] shrink-0">
      <polyline points="4 7 20 7" />
      <path d="M9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2" />
      <path d="M6.5 7l1 12a2 2 0 0 0 2 2h5a2 2 0 0 0 2-2l1-12" />
    </svg>
  )
}

function BackIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" className="h-[17px] w-[17px]">
      <polyline points="15 5 8 12 15 19" />
    </svg>
  )
}

function ChevronIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className="h-[18px] w-[18px] shrink-0 text-[#8A837A]">
      <polyline points="9 6 15 12 9 18" />
    </svg>
  )
}

function AlertIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-7 w-7">
      <path d="M12 3 2 20h20L12 3z" />
      <line x1="12" y1="10" x2="12" y2="14.5" />
      <line x1="12" y1="17.5" x2="12" y2="17.5" />
    </svg>
  )
}

function SettingsRow({ icon, label, onClick, chevron }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex w-full items-center gap-[14px] px-[18px] py-[17px] text-left transition hover:bg-ink/[0.03]"
    >
      <span className="text-ink">{icon}</span>
      <span className="flex-1 font-ui text-[15px] font-medium text-ink">{label}</span>
      {chevron && <ChevronIcon />}
    </button>
  )
}

function SignOutDialog({ open, onCancel, onConfirm, signingOut }) {
  if (!open) return null
  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 p-4"
      onClick={() => !signingOut && onCancel()}
    >
      <div
        className="brand-v2 w-full max-w-[340px] rounded-2xl bg-bone p-5 text-center shadow-xl"
        onClick={(event) => event.stopPropagation()}
      >
        <p className="font-journal text-lg font-semibold text-ink">¿Cerrar sesión?</p>
        <p className="mt-1.5 font-ui text-sm text-[#5A544C]">
          Podrás volver a iniciar sesión cuando quieras.
        </p>
        <div className="mt-5 flex flex-col gap-2">
          <button
            type="button"
            onClick={onConfirm}
            disabled={signingOut}
            className="rounded-full bg-ink py-2.5 font-ui text-sm font-bold text-bone transition active:scale-[0.98] disabled:opacity-50"
          >
            {signingOut ? 'Cerrando sesión...' : 'Cerrar sesión'}
          </button>
          <button
            type="button"
            onClick={onCancel}
            disabled={signingOut}
            className="py-2 font-ui text-sm font-medium text-ink/50 transition hover:text-ink/70 disabled:opacity-50"
          >
            Cancelar
          </button>
        </div>
      </div>
    </div>,
    document.body,
  )
}

// Bottom sheet (pantalla 8): fricción deliberada — escribir "ELIMINAR"
// exacto es lo único que habilita el botón destructivo, no basta con
// confirmar un diálogo. `projectsCount` viene ya cargado de App.jsx, no
// hace falta pedirlo aparte.
function DeleteAccountSheet({ open, projectsCount, onCancel, onConfirm, deleting, error }) {
  const [confirmText, setConfirmText] = useState('')

  if (!open) return null

  const canDelete = confirmText === 'ELIMINAR'

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink/50 sm:items-center" onClick={() => !deleting && onCancel()}>
      <div
        className="brand-v2 w-full max-w-[440px] rounded-t-[28px] bg-bone px-7 pb-9 pt-8 sm:rounded-[28px] sm:shadow-xl"
        onClick={(event) => event.stopPropagation()}
      >
        <span className="mb-[22px] flex h-[60px] w-[60px] items-center justify-center rounded-full bg-danger/10 text-danger">
          <AlertIcon />
        </span>
        <h3 className="mb-3 font-journal text-[26px] font-semibold leading-[1.12] tracking-[-0.01em] text-ink">
          ¿Eliminar tu cuenta?
        </h3>
        <p className="mb-[22px] font-ui text-sm leading-[1.5] text-[#5A544C]">
          Se borran tu cuenta y{' '}
          <b className="font-bold text-ink">
            {projectsCount === 1 ? 'tu proyecto' : `tus ${projectsCount} proyectos`}
          </b>
          . No tiene vuelta atrás.
        </p>

        <label className="mb-2 block font-ui text-[11px] font-bold uppercase tracking-[0.12em] text-[#6F675D]">
          Escribe ELIMINAR para confirmar
        </label>
        <div className="mb-6 flex h-[54px] items-center rounded-[14px] border-[1.5px] border-ink/20 bg-surface px-4 focus-within:border-ink focus-within:shadow-[0_0_0_3px_rgba(58,52,46,0.12)]">
          <input
            type="text"
            value={confirmText}
            onChange={(event) => setConfirmText(event.target.value)}
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
            className="w-full bg-transparent font-ui text-[15px] tracking-[0.06em] text-ink placeholder:text-ink/40 focus:outline-none"
          />
        </div>

        {error && <p className="mb-4 font-ui text-[13px] text-danger-deep">{error}</p>}

        <div className="flex flex-col gap-3">
          <button
            type="button"
            onClick={onConfirm}
            disabled={!canDelete || deleting}
            className="flex h-[54px] items-center justify-center rounded-[27px] bg-danger font-ui text-[15px] font-bold text-bone transition active:scale-[0.98] disabled:opacity-40"
          >
            {deleting ? 'Eliminando...' : 'Eliminar para siempre'}
          </button>
          <button
            type="button"
            onClick={onCancel}
            disabled={deleting}
            className="flex h-[54px] items-center justify-center rounded-[27px] border-[1.5px] border-ink/25 font-ui text-[15px] font-bold text-ink transition disabled:opacity-50"
          >
            Cancelar
          </button>
        </div>
      </div>
    </div>,
    document.body,
  )
}

function AccountPage({ auth, projectsCount }) {
  const navigate = useNavigate()
  const [signOutOpen, setSignOutOpen] = useState(false)
  const [signingOut, setSigningOut] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState(null)

  const handleConfirmSignOut = async () => {
    setSigningOut(true)
    try {
      await auth.signOut()
      navigate('/login')
    } catch {
      setSigningOut(false)
    }
  }

  const handleConfirmDelete = async () => {
    setDeleting(true)
    setDeleteError(null)
    try {
      await auth.deleteAccount()
      navigate('/login')
    } catch {
      setDeleteError('No se pudo eliminar la cuenta. Intenta de nuevo.')
      setDeleting(false)
    }
  }

  const initial = (auth.email?.[0] ?? '?').toUpperCase()

  return (
    <div className="brand-v2 flex min-h-screen flex-col bg-bone">
      <div className="flex w-full flex-1 flex-col lg:mx-auto lg:max-w-[440px]">
        <div className="flex items-center gap-3 px-5 pt-4 sm:px-6">
          <button
            type="button"
            onClick={() => navigate('/ajustes')}
            aria-label="Volver a Ajustes"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-ink/[0.07] text-ink transition hover:bg-ink/[0.12]"
          >
            <BackIcon />
          </button>
          <span className="font-ui text-[13px] font-medium text-[#6F675D]">Ajustes</span>
        </div>

        <div className="px-6 pb-3 pt-4 sm:px-8">
          <h1 className="font-journal text-[30px] font-semibold leading-none tracking-[-0.01em] text-ink">
            Tu cuenta
          </h1>
        </div>

        <div className="flex flex-1 flex-col px-6 pb-6 pt-1.5 sm:px-8">
          {auth.isAnonymous ? (
            <>
              <Link
                to="/registro"
                className="flex items-center justify-between gap-3 rounded-[18px] border-[1.5px] border-ink/[0.14] bg-surface px-[18px] py-[17px] transition hover:-translate-y-0.5 hover:shadow-md"
              >
                <span className="font-ui text-sm text-ink">
                  Modo invitado — crea una cuenta para no perder tus proyectos.
                </span>
                <span className="shrink-0 font-ui text-sm font-bold text-ink underline">
                  Crear cuenta
                </span>
              </Link>
              <p className="mt-4 text-center font-ui text-[13.5px] text-[#5A544C]">
                ¿Ya tienes cuenta?{' '}
                <Link to="/login" className="font-bold text-ink">
                  Inicia sesión
                </Link>
              </p>
            </>
          ) : (
            <>
              <div className="mb-7 flex items-center gap-[14px] rounded-[18px] border-[1.5px] border-ink/[0.14] bg-surface px-[18px] py-4">
                <span className="flex h-[50px] w-[50px] shrink-0 items-center justify-center rounded-full bg-lime font-journal text-[22px] font-semibold text-ink">
                  {initial}
                </span>
                <div className="min-w-0">
                  <div className="mb-[3px] font-ui text-[11px] font-bold uppercase tracking-[0.1em] text-[#8A837A]">
                    Email
                  </div>
                  <div className="truncate font-ui text-[15px] font-medium text-ink">
                    {auth.email}
                  </div>
                </div>
              </div>

              <div className="mb-3 pl-0.5 font-ui text-[11px] font-bold uppercase tracking-[0.12em] text-[#6F675D]">
                Seguridad
              </div>
              <div className="mb-7 overflow-hidden rounded-[18px] border-[1.5px] border-ink/[0.14] bg-surface">
                <SettingsRow
                  icon={<LockIcon />}
                  label="Cambiar contraseña"
                  chevron
                  onClick={() => navigate('/cuenta/cambiar-contrasena')}
                />
              </div>

              <div className="mb-3 pl-0.5 font-ui text-[11px] font-bold uppercase tracking-[0.12em] text-[#6F675D]">
                Sesión
              </div>
              <div className="mb-9 overflow-hidden rounded-[18px] border-[1.5px] border-ink/[0.14] bg-surface">
                <SettingsRow icon={<LogoutIcon />} label="Cerrar sesión" onClick={() => setSignOutOpen(true)} />
              </div>

              <div className="min-h-3 flex-1" />

              <div className="border-t-[1.5px] border-danger/25 pt-5">
                <button
                  type="button"
                  onClick={() => setDeleteOpen(true)}
                  className="flex items-center gap-3 px-0.5 py-1 text-left"
                >
                  <span className="text-danger">
                    <TrashIcon />
                  </span>
                  <span className="font-ui text-[14.5px] font-bold text-danger">
                    Eliminar cuenta
                  </span>
                </button>
                <p className="mt-2 pl-[30px] font-ui text-xs leading-[1.45] text-[#8A837A]">
                  Borra tu cuenta y todos tus proyectos. No tiene vuelta atrás.
                </p>
              </div>
            </>
          )}
        </div>
      </div>

      <BottomNav active="ajustes" />

      <SignOutDialog
        open={signOutOpen}
        signingOut={signingOut}
        onCancel={() => !signingOut && setSignOutOpen(false)}
        onConfirm={handleConfirmSignOut}
      />

      <DeleteAccountSheet
        open={deleteOpen}
        projectsCount={projectsCount}
        deleting={deleting}
        error={deleteError}
        onCancel={() => !deleting && setDeleteOpen(false)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  )
}

export default AccountPage
