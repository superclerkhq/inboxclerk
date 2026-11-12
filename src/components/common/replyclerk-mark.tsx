/** Replyclerk's mark: a speech bubble, in the text's own colour. */
export function ReplyclerkMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden className={className}>
      <path
        fill="currentColor"
        d="M8 3h16a5 5 0 0 1 5 5v11a5 5 0 0 1-5 5H13.5l-6.5 5v-5.3A5 5 0 0 1 3 19V8a5 5 0 0 1 5-5Z"
      />
    </svg>
  )
}
