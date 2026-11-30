import { ChevronLeft, ChevronRight } from 'lucide-react';

export function Pagination({ page, totalPages, onPageChange }) {
  if (totalPages <= 1) return null;

  return (
    <div className="flex items-center justify-between border-t border-[#E2DFD7] pt-4 text-sm">
      <span className="text-[#5A6572]">
        Page <span className="font-medium text-[#16202A]">{page}</span> of{' '}
        <span className="font-medium text-[#16202A]">{totalPages}</span>
      </span>
      <div className="flex items-center gap-2">
        <button
          type="button"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
          className="inline-flex items-center gap-1 rounded-lg border border-[#D8D4CA] bg-white px-3 py-1.5 font-medium text-[#16202A] hover:bg-[#F6F5F1] disabled:opacity-40"
        >
          <ChevronLeft className="h-4 w-4" />
          Previous
        </button>
        <button
          type="button"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
          className="inline-flex items-center gap-1 rounded-lg border border-[#D8D4CA] bg-white px-3 py-1.5 font-medium text-[#16202A] hover:bg-[#F6F5F1] disabled:opacity-40"
        >
          Next
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
