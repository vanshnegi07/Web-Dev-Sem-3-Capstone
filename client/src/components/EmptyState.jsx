export function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[#D8D4CA] bg-white px-6 py-12 text-center">
      {Icon && (
        <div className="mb-3 rounded-lg bg-[#F3F1EC] p-3 text-[#5A6572]">
          <Icon className="h-6 w-6" />
        </div>
      )}
      <h3 className="text-base font-semibold text-[#16202A]">{title}</h3>
      {description && <p className="mt-1 max-w-md text-sm text-[#5A6572]">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
