export function AnalyticsBarChart({ items = [] }) {
  if (!items.length) return null;

  return (
    <div className="space-y-3">
      {items.map((item) => {
        const pct = Math.min(100, Math.max(0, Number(item.accuracy_pct || 0)));
        const barColor =
          pct >= 70 ? 'bg-[#1D4E4E]' : pct >= 40 ? 'bg-amber-600' : 'bg-rose-700';

        return (
          <div key={item.question_id} className="rounded-lg border border-[#E2DFD7] bg-[#FAF9F6] p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
              <div className="flex items-center gap-2">
                <span className="rounded bg-[#EAE7DF] px-2 py-0.5 font-mono text-xs font-semibold text-[#16202A]">
                  Q{item.sort_order}
                </span>
                <span className="font-medium text-[#16202A]">{item.topic}</span>
                <span className="text-xs text-[#5A6572]">
                  ({item.type === 'mcq' ? 'MCQ' : item.type === 'true_false' ? 'T/F' : 'Short'})
                </span>
              </div>
              <div className="font-mono text-xs text-[#5A6572] tabular-nums">
                {item.correct_count || 0} correct · avg {item.avg_marks}/{item.max_marks} marks ({pct}%)
              </div>
            </div>
            <p className="mt-1.5 line-clamp-1 text-xs text-[#5A6572]">{item.prompt}</p>
            <div className="mt-2.5 h-2.5 w-full overflow-hidden rounded-full bg-[#E6E3DB]">
              <div
                className={`h-full rounded-full transition-all ${barColor}`}
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}
