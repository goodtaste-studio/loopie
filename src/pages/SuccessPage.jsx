import { useNavigate } from 'react-router-dom'

// Pantalla dedicada (no un branch dentro de RegisterPage) porque hay DOS
// caminos que deben aterrizar aquí: el submit de email/contraseña (swap
// de cliente, misma carga de página) y la vuelta del redirect de Google
// OAuth (carga de página nueva, todo el estado de React se pierde) — solo
// una ruta propia sirve a ambos por igual.
function SuccessPage({ projects }) {
  const navigate = useNavigate()
  const count = projects.length

  return (
    <div className="brand-v2 flex min-h-screen flex-col items-center justify-center bg-bone px-8 text-center">
      <span className="mb-7 flex h-[76px] w-[76px] items-center justify-center rounded-full bg-ink/[0.08]">
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="h-[34px] w-[34px] text-ink"
        >
          <polyline points="4 12.5 9.5 18 20 6" />
        </svg>
      </span>

      <h1 className="mb-4 whitespace-nowrap font-journal text-[28px] font-semibold leading-[1.2] tracking-[-0.02em] text-ink">
        Todo en su sitio
      </h1>

      <p className="mb-10 max-w-[30ch] font-ui text-[14.5px] leading-[1.5] text-[#5A544C]">
        {count > 0 ? (
          <>
            Tu cuenta está lista y {count === 1 ? 'tu' : 'tus'}{' '}
            <b className="font-bold text-ink">
              {count} proyecto{count === 1 ? '' : 's'}
            </b>{' '}
            {count === 1 ? 'sigue' : 'siguen'} aquí contigo. No se ha perdido
            ni una vuelta.
          </>
        ) : (
          'Tu cuenta está lista. A partir de ahora, cada proyecto que crees se queda contigo.'
        )}
      </p>

      <button
        type="button"
        onClick={() => navigate('/')}
        className="flex h-14 w-full items-center justify-center rounded-full bg-lime font-ui text-[15px] font-bold text-ink shadow-[0_8px_22px_rgba(200,240,49,0.4),0_2px_6px_rgba(58,52,46,0.1)] transition hover:scale-[1.01] active:scale-95"
      >
        Ver mis proyectos
      </button>
    </div>
  )
}

export default SuccessPage
