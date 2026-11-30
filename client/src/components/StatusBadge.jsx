const STYLES = {
  active: 'border-emerald-200 bg-emerald-50 text-emerald-800',
  published: 'border-teal-200 bg-teal-50 text-teal-800',
  evaluated: 'border-emerald-200 bg-emerald-50 text-emerald-800',
  passed: 'border-emerald-200 bg-emerald-50 text-emerald-800',
  upcoming: 'border-amber-200 bg-amber-50 text-amber-800',
  submitted: 'border-amber-200 bg-amber-50 text-amber-800',
  in_progress: 'border-sky-200 bg-sky-50 text-sky-800',
  draft: 'border-slate-200 bg-slate-100 text-slate-700',
  closed: 'border-slate-200 bg-slate-100 text-slate-600',
  archived: 'border-slate-200 bg-slate-100 text-slate-500',
  easy: 'border-emerald-200 bg-emerald-50 text-emerald-800',
  medium: 'border-amber-200 bg-amber-50 text-amber-800',
  hard: 'border-rose-200 bg-rose-50 text-rose-800',
  admin: 'border-slate-300 bg-slate-900 text-white',
  teacher: 'border-teal-200 bg-teal-50 text-teal-900',
  student: 'border-stone-200 bg-stone-100 text-stone-800',
};

const LABELS = {
  in_progress: 'In Progress',
  submitted: 'Pending Review',
  evaluated: 'Evaluated',
  true_false: 'True / False',
  short_answer: 'Short Answer',
  mcq: 'MCQ',
};

export function StatusBadge({ value, label }) {
  const key = String(value || '').toLowerCase();
  const cls = STYLES[key] || 'border-slate-200 bg-slate-100 text-slate-700';
  const text = label || LABELS[key] || String(value || '').replace(/_/g, ' ');

  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium capitalize ${cls}`}
    >
      {text}
    </span>
  );
}
