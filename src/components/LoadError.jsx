// Fallo al cargar datos: nunca debe parecer una lista vacía.
function LoadError({ message, onRetry, fullScreen = false }) {
  return (
    <div
      role="alert"
      className={`brand-v2 flex flex-col items-center justify-center gap-4 px-6 text-center ${
        fullScreen ? 'min-h-screen bg-bone' : 'rounded-[20px] bg-surface py-8'
      }`}
    >
      <p className="max-w-[280px] font-journal text-[19px] font-semibold leading-snug text-ink">
        {message}
      </p>
      <p className="max-w-[280px] font-ui text-[13.5px] leading-[1.5] text-[#6F675D]">
        Tus datos siguen ahí. Revisa la conexión y vuelve a intentarlo.
      </p>
      <button
        type="button"
        onClick={onRetry}
        className="flex h-12 items-center justify-center rounded-full bg-ink px-7 font-ui text-[14px] font-bold text-bone transition active:scale-[0.98]"
      >
        Reintentar
      </button>
    </div>
  )
}

export default LoadError
