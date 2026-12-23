export const formatINR = (amount) => {
  const num = Number(amount || 0);
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(num);
};

export const formatDate = (dateStr) => {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
};

export const formatDateTime = (dateStr) => {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

export const daysUntil = (dateStr) => {
  if (!dateStr) return null;
  const target = new Date(dateStr);
  const diff = target.getTime() - Date.now();
  return Math.ceil(diff / (1000 * 60 * 60 * 24));
};

export const STATUS_STYLES = {
  // Orders
  placed: 'bg-slate-100 text-slate-700 border-slate-200',
  routed: 'bg-blue-50 text-blue-700 border-blue-200',
  processing: 'bg-amber-50 text-amber-700 border-amber-200',
  partially_collected: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  collected: 'bg-teal-50 text-teal-700 border-teal-200',
  invoiced: 'bg-purple-50 text-purple-700 border-purple-200',
  dispatched: 'bg-sky-50 text-sky-700 border-sky-200',
  delivered: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  cancelled: 'bg-rose-50 text-rose-700 border-rose-200',

  // Sub-orders
  pending: 'bg-amber-50 text-amber-700 border-amber-200',
  accepted: 'bg-blue-50 text-blue-700 border-blue-200',
  packing: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  dispatched_to_hub: 'bg-sky-50 text-sky-700 border-sky-200',
  received_at_hub: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  shortage_reported: 'bg-orange-50 text-orange-700 border-orange-200',
  rejected: 'bg-rose-50 text-rose-700 border-rose-200',

  // Payments
  unpaid: 'bg-rose-50 text-rose-700 border-rose-200',
  partial: 'bg-amber-50 text-amber-700 border-amber-200',
  paid: 'bg-emerald-50 text-emerald-700 border-emerald-200',

  // Users
  active: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  suspended: 'bg-rose-50 text-rose-700 border-rose-200',

  // Channels
  in_app: 'bg-slate-100 text-slate-700 border-slate-200',
  whatsapp: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  sms: 'bg-sky-50 text-sky-700 border-sky-200',
  email: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  queued: 'bg-amber-50 text-amber-700 border-amber-200',
  sent: 'bg-teal-50 text-teal-700 border-teal-200',
  read: 'bg-slate-100 text-slate-600 border-slate-200',
  failed: 'bg-rose-50 text-rose-700 border-rose-200',
};

export const formatStatusLabel = (status) => {
  if (!status) return 'Unknown';
  return status.replace(/_/g, ' ').replace(/\b\w/g, (l) => l.toUpperCase());
};
