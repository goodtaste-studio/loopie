import { STATUS_META } from '../data/projects'

function StatusBadge({ status }) {
  const meta = STATUS_META[status]

  return (
    <span
      className={`inline-flex shrink-0 items-center rounded-full px-2.5 py-1 text-xs font-medium ${meta.badge}`}
    >
      {meta.label}
    </span>
  )
}

export default StatusBadge
