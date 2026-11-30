export function LogoMark({ className = 'h-8 w-8' }) {
  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect width="36" height="36" rx="8" fill="#1D4E4E" />
      <path
        d="M10 11.5C10 10.6716 10.6716 10 11.5 10H24.5C25.3284 10 26 10.6716 26 11.5V24.5C26 25.3284 25.3284 26 24.5 26H11.5C10.6716 26 10 25.3284 10 24.5V11.5Z"
        stroke="#F6F5F1"
        strokeWidth="1.75"
      />
      <path d="M13.5 15H22.5" stroke="#F6F5F1" strokeWidth="1.75" strokeLinecap="round" />
      <path d="M13.5 18.5H19" stroke="#F6F5F1" strokeWidth="1.75" strokeLinecap="round" />
      <path
        d="M14 22L15.6 23.5L19 20"
        stroke="#86EFAC"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
