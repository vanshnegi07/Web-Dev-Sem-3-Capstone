export function LoadingSpinner({ label = 'Loading...' }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-16 text-sm text-[#5A6572]">
      <div className="h-7 w-7 animate-spin rounded-full border-2 border-[#D6D2C9] border-t-[#1D4E4E]" />
      <span>{label}</span>
    </div>
  );
}
