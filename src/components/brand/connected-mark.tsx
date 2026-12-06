/** The Make My Marriage logo mark: three linked arches. Decorative by default. */
export function ConnectedMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <path
        d="M6 36V22a9 9 0 0 1 18 0v14m-9 0V22a9 9 0 0 1 18 0v14m-9 0V22a9 9 0 0 1 18 0v14"
        stroke="currentColor"
        strokeWidth="3.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
