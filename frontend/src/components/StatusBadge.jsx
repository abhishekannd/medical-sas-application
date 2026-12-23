import { STATUS_STYLES, formatStatusLabel } from '../utils/format';

export default function StatusBadge({ status, label, className = '' }) {
  const style = STATUS_STYLES[status] || 'bg-slate-100 text-slate-700 border-slate-200';
  return (
    <span
      className={`inline-flex items-center whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs font-semibold ${style} ${className}`}
    >
      {label || formatStatusLabel(status)}
    </span>
  );
}
