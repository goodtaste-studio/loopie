function ProgressBar({ value }) {
  const clamped = Math.min(100, Math.max(0, value))

  return (
    <div>
      <div className="mb-1 flex items-center justify-between text-xs text-ink/60">
        <span>Progreso</span>
        <span className="font-medium text-ink">{clamped}%</span>
      </div>
      <div className="h-2 w-full overflow-hidden rounded-full bg-ink/10">
        <div
          className="h-full rounded-full bg-brand-red"
          style={{ width: `${clamped}%` }}
        />
      </div>
    </div>
  )
}

export default ProgressBar
