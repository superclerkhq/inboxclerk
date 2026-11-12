/** Deskclerk's mark: the bell on a front desk, in the text's own colour. */
export function DeskclerkMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" fill="currentColor" aria-hidden className={className}>
      <circle cx="16" cy="7" r="2.5" />
      <path d="M4.5 21.5a11.5 11.5 0 0 1 23 0Z" />
      <rect x="2.5" y="23.5" width="27" height="4.5" rx="2.25" />
    </svg>
  )
}
