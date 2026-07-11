import { useState } from 'react'
import { createPortal } from 'react-dom'
import { Link, useNavigate } from 'react-router-dom'

const inputClass =
  'w-full rounded-full border border-ink/15 bg-white px-3.5 py-2 text-sm text-ink placeholder:text-ink/40 focus:border-ink/30 focus:outline-none'

function BackButton() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-5 w-5"
    >
      <path d="M19 12H5M12 19l-7-7 7-7" />
    </svg>
  )
}

function Section({ title, children }) {
  return (
    <div className="mb-4 rounded-2xl border border-ink/10 bg-white/50 p-4">
      <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-ink/50">
        {title}
      </p>
      {children}
    </div>
  )
}

function ChangePasswordSection({ auth }) {
  const [open, setOpen] = useState(false)
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState(null)
  const [success, setSuccess] = useState(false)

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (isSubmitting) return
    if (password.length < 6) {
      setError('La contraseña debe tener al menos 6 caracteres.')
      return
    }
    if (password !== confirmPassword) {
      setError('Las contraseñas no coinciden.')
      return
    }
    setIsSubmitting(true)
    setError(null)
    try {
      await auth.updatePassword(password)
      setSuccess(true)
      setPassword('')
      setConfirmPassword('')
    } catch (err) {
      setError('No se pudo actualizar la contraseña. Intenta de nuevo.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <Section title="Contraseña">
      {!open ? (
        <button
          type="button"
          onClick={() => {
            setOpen(true)
            setSuccess(false)
          }}
          className="w-full rounded-full border border-ink/15 py-2 text-sm font-medium text-ink transition hover:border-ink/30"
        >
          Cambiar contraseña
        </button>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-2">
          <input
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="Nueva contraseña"
            autoFocus
            className={inputClass}
          />
          <input
            type="password"
            value={confirmPassword}
            onChange={(event) => setConfirmPassword(event.target.value)}
            placeholder="Confirmar contraseña"
            className={inputClass}
          />
          {error && <p className="text-sm text-brand-red">{error}</p>}
          {success && (
            <p className="text-sm text-ink/60">Contraseña actualizada.</p>
          )}
          <div className="flex gap-2 pt-1">
            <button
              type="submit"
              disabled={isSubmitting}
              className="flex-1 rounded-full bg-brand-red py-2 text-sm font-medium text-cream transition hover:bg-brand-red/90 disabled:opacity-50"
            >
              {isSubmitting ? 'Guardando...' : 'Guardar'}
            </button>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="flex-1 rounded-full border border-ink/15 py-2 text-sm font-medium text-ink/70 transition hover:border-ink/30"
            >
              Cancelar
            </button>
          </div>
        </form>
      )}
    </Section>
  )
}

function ChangeEmailSection({ auth }) {
  const [open, setOpen] = useState(false)
  const [newEmail, setNewEmail] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState(null)
  const [pending, setPending] = useState(false)

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (isSubmitting || !newEmail.trim()) return
    setIsSubmitting(true)
    setError(null)
    try {
      await auth.updateEmail(newEmail.trim())
      setPending(true)
    } catch (err) {
      setError('No se pudo actualizar el email. Intenta de nuevo.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <Section title="Email">
      <p className="mb-3 text-sm text-ink">{auth.email}</p>
      {!open ? (
        <button
          type="button"
          onClick={() => {
            setOpen(true)
            setPending(false)
            setNewEmail('')
          }}
          className="w-full rounded-full border border-ink/15 py-2 text-sm font-medium text-ink transition hover:border-ink/30"
        >
          Cambiar email
        </button>
      ) : pending ? (
        <p className="text-sm text-ink/60">
          Te enviamos un enlace de confirmación a <strong>{newEmail}</strong>.
          Tu email actual sigue activo hasta que confirmes el cambio.
        </p>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-2">
          <input
            type="email"
            value={newEmail}
            onChange={(event) => setNewEmail(event.target.value)}
            placeholder="Nuevo email"
            autoFocus
            className={inputClass}
          />
          {error && <p className="text-sm text-brand-red">{error}</p>}
          <div className="flex gap-2 pt-1">
            <button
              type="submit"
              disabled={isSubmitting}
              className="flex-1 rounded-full bg-brand-red py-2 text-sm font-medium text-cream transition hover:bg-brand-red/90 disabled:opacity-50"
            >
              {isSubmitting ? 'Guardando...' : 'Guardar'}
            </button>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="flex-1 rounded-full border border-ink/15 py-2 text-sm font-medium text-ink/70 transition hover:border-ink/30"
            >
              Cancelar
            </button>
          </div>
        </form>
      )}
    </Section>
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
        className="w-full max-w-[340px] rounded-2xl bg-cream p-5 text-center shadow-xl"
        onClick={(event) => event.stopPropagation()}
      >
        <p className="text-base font-semibold text-ink">¿Cerrar sesión?</p>
        <p className="mt-1 text-sm text-ink/60">
          Podrás volver a iniciar sesión cuando quieras.
        </p>
        <div className="mt-5 flex flex-col gap-2">
          <button
            type="button"
            onClick={onConfirm}
            disabled={signingOut}
            className="rounded-full bg-ink py-2.5 text-sm font-medium text-cream transition hover:bg-ink/90 disabled:opacity-50"
          >
            {signingOut ? 'Cerrando sesión...' : 'Cerrar sesión'}
          </button>
          <button
            type="button"
            onClick={onCancel}
            disabled={signingOut}
            className="py-2 text-sm font-medium text-ink/50 transition hover:text-ink/70 disabled:opacity-50"
          >
            Cancelar
          </button>
        </div>
      </div>
    </div>,
    document.body,
  )
}

function DeleteAccountDialog({ step, projectsCount, onCancel, onConfirmStep1, onConfirmDelete, deleting, error }) {
  if (step === 0) return null

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 p-4"
      onClick={() => !deleting && onCancel()}
    >
      <div
        className="w-full max-w-[340px] rounded-2xl bg-cream p-5 text-center shadow-xl"
        onClick={(event) => event.stopPropagation()}
      >
        {step === 1 ? (
          <>
            <p className="text-base font-semibold text-ink">
              ¿Eliminar tu cuenta?
            </p>
            <p className="mt-1 text-sm text-ink/60">
              Se borrarán permanentemente tu cuenta y{' '}
              {projectsCount === 1
                ? 'tu proyecto'
                : `tus ${projectsCount} proyectos`}
              , con todo su contador, diario y materiales. Esta acción no se
              puede deshacer.
            </p>
            <div className="mt-5 flex flex-col gap-2">
              <button
                type="button"
                onClick={onConfirmStep1}
                className="rounded-full bg-brand-red py-2.5 text-sm font-medium text-cream transition hover:bg-brand-red/90"
              >
                Continuar
              </button>
              <button
                type="button"
                onClick={onCancel}
                className="py-2 text-sm font-medium text-ink/50 transition hover:text-ink/70"
              >
                Cancelar
              </button>
            </div>
          </>
        ) : (
          <>
            <p className="text-base font-semibold text-ink">
              ¿Estás completamente segura?
            </p>
            <p className="mt-1 text-sm text-ink/60">
              No hay vuelta atrás: perderás todos tus datos para siempre.
            </p>
            {error && (
              <p className="mt-2 text-sm text-brand-red">{error}</p>
            )}
            <div className="mt-5 flex flex-col gap-2">
              <button
                type="button"
                onClick={onConfirmDelete}
                disabled={deleting}
                className="rounded-full bg-brand-red py-2.5 text-sm font-medium text-cream transition hover:bg-brand-red/90 disabled:opacity-50"
              >
                {deleting
                  ? 'Eliminando...'
                  : 'Sí, eliminar mi cuenta permanentemente'}
              </button>
              <button
                type="button"
                onClick={onCancel}
                disabled={deleting}
                className="py-2 text-sm font-medium text-ink/50 transition hover:text-ink/70 disabled:opacity-50"
              >
                Cancelar
              </button>
            </div>
          </>
        )}
      </div>
    </div>,
    document.body,
  )
}

function AccountPage({ auth, projectsCount }) {
  const navigate = useNavigate()
  const [deleteStep, setDeleteStep] = useState(0)
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState(null)
  const [signOutOpen, setSignOutOpen] = useState(false)
  const [signingOut, setSigningOut] = useState(false)

  const handleConfirmDelete = async () => {
    setDeleting(true)
    setDeleteError(null)
    try {
      await auth.deleteAccount()
      navigate('/login')
    } catch (err) {
      setDeleteError('No se pudo eliminar la cuenta. Intenta de nuevo.')
      setDeleting(false)
    }
  }

  const handleConfirmSignOut = async () => {
    setSigningOut(true)
    try {
      await auth.signOut()
      navigate('/login')
    } catch (err) {
      setSigningOut(false)
    }
  }

  return (
    <div className="min-h-screen bg-cream">
      <div className="mx-auto w-full lg:max-w-[800px]">
        <div className="px-4 py-6 sm:px-6">
          <div className="mb-6 flex items-center gap-3">
            <button
              type="button"
              onClick={() => navigate('/')}
              aria-label="Volver"
              className="flex h-9 w-9 items-center justify-center rounded-full bg-white/60 text-ink transition hover:bg-white"
            >
              <BackButton />
            </button>
            <h1 className="text-xl font-bold tracking-tight text-ink">
              Cuenta
            </h1>
          </div>

          {auth.isAnonymous ? (
            <Link
              to="/registro"
              className="flex items-center justify-between gap-3 rounded-2xl bg-ink px-4 py-3 text-sm text-cream transition hover:bg-ink/90"
            >
              <span>Crear cuenta para no perder tus proyectos</span>
              <span className="font-medium underline">Crear cuenta</span>
            </Link>
          ) : (
            <>
              <Section title="Proyectos">
                <p className="text-sm text-ink">
                  {projectsCount === 1
                    ? '1 proyecto guardado'
                    : `${projectsCount} proyectos guardados`}
                </p>
              </Section>

              <ChangeEmailSection auth={auth} />
              <ChangePasswordSection auth={auth} />

              <Section title="Sesión">
                <button
                  type="button"
                  onClick={() => setSignOutOpen(true)}
                  className="w-full rounded-full border border-ink/15 py-2 text-sm font-medium text-ink transition hover:border-ink/30"
                >
                  Cerrar sesión
                </button>
              </Section>

              <Section title="Zona de peligro">
                <button
                  type="button"
                  onClick={() => {
                    setDeleteError(null)
                    setDeleteStep(1)
                  }}
                  className="w-full rounded-full border border-brand-red/30 py-2 text-sm font-medium text-brand-red transition hover:bg-brand-red/5"
                >
                  Eliminar cuenta
                </button>
              </Section>
            </>
          )}
        </div>
      </div>

      <SignOutDialog
        open={signOutOpen}
        signingOut={signingOut}
        onCancel={() => !signingOut && setSignOutOpen(false)}
        onConfirm={handleConfirmSignOut}
      />

      <DeleteAccountDialog
        step={deleteStep}
        projectsCount={projectsCount}
        deleting={deleting}
        error={deleteError}
        onCancel={() => !deleting && setDeleteStep(0)}
        onConfirmStep1={() => setDeleteStep(2)}
        onConfirmDelete={handleConfirmDelete}
      />
    </div>
  )
}

export default AccountPage
