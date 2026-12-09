import { CircleNotch, User, X } from "@phosphor-icons/react"
import * as DropdownMenu from "@radix-ui/react-dropdown-menu"
import { clsx } from "clsx"
import type { ButtonHTMLAttributes, FormEvent, InputHTMLAttributes, ReactNode } from "react"

import { app, Apps } from "@/lib/inbox"

// Raised buttons press with their own shadows; flat ones sink into a small well.
const Variants = {
  primary:
    "bg-gradient-to-b from-brand to-brand-deep text-brand-foreground shadow-(--shadow-btn-primary) hover:brightness-[1.08] press:brightness-[0.97] press:shadow-(--shadow-btn-primary-active)",
  secondary:
    "bg-gradient-to-b from-background to-muted text-foreground shadow-(--shadow-btn-secondary) hover:brightness-[0.98] press:shadow-(--shadow-btn-secondary-active)",
  ghost: "text-muted-foreground hover:bg-foreground/5 hover:text-foreground press:shadow-(--shadow-press)",
  danger: "bg-destructive/10 text-destructive hover:bg-destructive/15 press:shadow-(--shadow-press)",
  success:
    "bg-emerald-500/10 text-emerald-700 hover:bg-emerald-500/15 press:shadow-(--shadow-press) dark:text-emerald-400",
}
const Sizes = { sm: "h-7 gap-1.5 px-2.5 text-xs", md: "h-8 gap-1.5 px-3 text-xs", lg: "h-9 gap-2 px-4 text-sm" }

/** A button's look, for a link that has to read as one. */
export const buttonClass = (variant: keyof typeof Variants = "primary", size: keyof typeof Sizes = "md") =>
  clsx(
    "inline-flex cursor-pointer items-center rounded-md font-medium transition-[color,background-color,box-shadow,filter] duration-240 ease-out press:duration-0",
    "outline-2 -outline-offset-2 outline-transparent focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50",
    Variants[variant],
    Sizes[size],
  )

/** A button; while its action is pending it spins and takes no more presses. */
export function Button({
  variant,
  size,
  pending = false,
  disabled,
  className,
  children,
  ...props
}: {
  variant?: keyof typeof Variants
  size?: keyof typeof Sizes
  pending?: boolean
} & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button className={clsx(buttonClass(variant, size), className)} disabled={disabled || pending} {...props}>
      {pending && <CircleNotch weight="bold" className="size-3.5 animate-spin" />}
      {children}
    </button>
  )
}

/** The pill a filter or a tab is drawn as: solid while it is the one chosen. */
export const chipClass = (active: boolean) =>
  clsx(
    "inline-flex h-8 shrink-0 cursor-pointer items-center gap-1.5 rounded-full px-3 text-[12.5px] transition-colors",
    active ? "bg-foreground text-background" : "bg-foreground/5 hover:bg-foreground/10",
  )

/** Inboxclerk's mark, a reception bell on the desk, in the text colour: the path public/favicon.svg draws. */
export const Mark = ({ className }: { className: string }) => (
  <svg viewBox="0 0 32 32" fill="currentColor" aria-hidden className={className}>
    <path d="M14.25 6.25a1.75 1.75 0 0 1 3.5 0v4.25h-3.5Z M4 22a12 12 0 0 1 24 0Z M4.75 24h22.5a2.25 2.25 0 0 1 0 4.5H4.75a2.25 2.25 0 0 1 0-4.5Z" />
  </svg>
)

export const Wordmark = () => (
  <span className="flex items-center gap-2 font-display text-[18px] leading-none font-semibold tracking-[-0.015em]">
    <Mark className="size-5 text-brand" />
    Inboxclerk
  </span>
)

/**
 * An app's logo in its own colours, which names the app unless `alt=""` says the text beside it does. It sits on a
 * white tile, which keeps dark logos visible on the dark theme.
 */
export const Logo = ({
  appID,
  alt = app(appID).name,
  className = "size-4",
}: {
  appID: string
  alt?: string
  className?: string
}) => (
  <img src={app(appID).logo} alt={alt} className={clsx("shrink-0 rounded bg-white object-contain p-px", className)} />
)

/** Apps by logo and name, in a row: by default, every one the Inbox answers. */
export const AppList = ({ ids = Apps.map((item) => item.id) }: { ids?: string[] }) => (
  <span className="inline-flex flex-wrap items-center justify-center gap-x-3 gap-y-1">
    {ids.map((id) => (
      <span key={id} className="inline-flex items-center gap-1.5">
        <Logo appID={id} alt="" />
        {app(id).name}
      </span>
    ))}
  </span>
)

const HUES = [264, 292, 330, 15, 45, 145, 185, 225]

/** A person's initials on a tint of their own, wearing the logo of the app they wrote from, where there is one. */
export function Avatar({
  name,
  seed,
  appID,
  className,
}: {
  name: string
  seed: string
  appID?: string
  className: string
}) {
  let hash = 0
  for (const char of seed) hash = (hash * 31 + char.charCodeAt(0)) >>> 0
  const tint = `oklch(0.62 0.16 ${HUES[hash % HUES.length]})`
  // Initials come from letters alone, so "@ada.l" reads A and a bare phone number shows the person.
  const words = name
    .replace(/[^\p{L}\s]/gu, "")
    .trim()
    .split(/\s+/)
  const initials = (words[0]![0] ?? "") + (words.length > 1 ? words.at(-1)![0] : "")
  return (
    <span className={clsx("relative shrink-0", className)}>
      <span
        aria-hidden
        style={{
          backgroundColor: `color-mix(in oklch, ${tint} 15%, transparent)`,
          color: `color-mix(in oklch, ${tint} 78%, var(--foreground))`,
        }}
        className="flex size-full items-center justify-center rounded-[9px] text-[11px] font-semibold uppercase"
      >
        {initials || <User weight="duotone" className="size-4" />}
      </span>
      {appID && <Logo appID={appID} className="absolute -right-0.5 -bottom-0.5 size-3.5 ring-2 ring-background" />}
    </span>
  )
}

/** A coloured name, such as a contact's stage or tag, with a way to take it off where it comes off. */
export const Pill = ({ color, onRemove, children }: { color: string; onRemove?: () => void; children: string }) => (
  <span className="inline-flex h-6 max-w-full items-center gap-1.5 rounded-full bg-foreground/5 px-2 text-xs">
    <span aria-hidden className="size-1.5 shrink-0 rounded-full" style={{ backgroundColor: color }} />
    <span dir="auto" className="truncate">
      {children}
    </span>
    {onRemove && (
      <button
        type="button"
        aria-label={`Remove ${children}`}
        onClick={onRemove}
        className="-mr-1 cursor-pointer rounded-full p-0.5 text-muted-foreground hover:text-foreground"
      >
        <X weight="bold" className="size-2.5" />
      </button>
    )}
  </span>
)

/** A menu of choices under its trigger, which Escape or a click outside closes. */
export const Menu = ({ trigger, label, children }: { trigger: ReactNode; label: string; children: ReactNode }) => (
  <DropdownMenu.Root>
    <DropdownMenu.Trigger asChild>{trigger}</DropdownMenu.Trigger>
    <DropdownMenu.Portal>
      <DropdownMenu.Content
        align="end"
        sideOffset={4}
        className="z-50 max-h-80 min-w-56 overflow-y-auto rounded-xl bg-card p-1 text-[13px] shadow-[0_0_0_0.5px_var(--chrome-edge),0_12px_32px_-8px_rgb(0_0_0/0.2)] motion-safe:animate-in motion-safe:fade-in-0 motion-safe:zoom-in-95"
      >
        <DropdownMenu.Label className="px-2 py-1.5 text-xs text-muted-foreground">{label}</DropdownMenu.Label>
        {children}
      </DropdownMenu.Content>
    </DropdownMenu.Portal>
  </DropdownMenu.Root>
)

export const MenuItem = ({ onSelect, children }: { onSelect: () => void; children: ReactNode }) => (
  <DropdownMenu.Item
    onSelect={onSelect}
    className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 outline-none data-highlighted:bg-foreground/5"
  >
    {children}
  </DropdownMenu.Item>
)

/** A query with nothing to show yet: a spinner while it loads, or why it failed and a way to try again. */
export const Loading = ({ query }: { query: { isError: boolean; error: Error | null; refetch: () => unknown } }) => (
  <div className="flex flex-col items-center gap-2 py-16 text-xs text-muted-foreground">
    {query.isError ? (
      <>
        <p className="text-destructive">{query.error?.message}</p>
        <button onClick={() => query.refetch()} className="cursor-pointer hover:text-foreground">
          Try again
        </button>
      </>
    ) : (
      <CircleNotch weight="bold" className="size-4 animate-spin" />
    )}
  </div>
)

/** Why the last try failed, by the form or the buttons that made it. */
export const Problem = ({ error }: { error: Error | null }) =>
  error && (
    <p role="alert" className="text-xs text-destructive">
      {error.message}
    </p>
  )

export const Empty = ({ title, children }: { title: string; children: ReactNode }) => (
  <div className="flex flex-col items-center gap-2 px-6 py-16 text-center">
    <p className="text-sm font-medium">{title}</p>
    <div className="max-w-sm text-xs text-muted-foreground">{children}</div>
  </div>
)

/** The next page of a list that has one. */
export const More = ({
  query,
}: {
  query: { hasNextPage: boolean; isFetchingNextPage: boolean; fetchNextPage: () => unknown }
}) =>
  query.hasNextPage && (
    <div className="flex justify-center p-3">
      <Button variant="ghost" size="sm" pending={query.isFetchingNextPage} onClick={() => query.fetchNextPage()}>
        Load more
      </Button>
    </div>
  )

/** The soft tile each item of a list sits on. */
export const ROW = "flex flex-wrap items-center gap-3 rounded-xl bg-surface-soft px-4 py-3"
/** The soft tile a part of a page sits on. */
export const TILE = "rounded-xl bg-surface-soft p-4"

/** The look of every text field, a textarea's too. */
export const FIELD = clsx(
  "w-full rounded-md border border-border/80 bg-background px-3 py-2 text-sm placeholder:text-muted-foreground",
  "outline-1 -outline-offset-1 outline-transparent transition-[border-color] hover:border-foreground/20 focus-visible:border-ring focus-visible:outline-ring",
  "disabled:cursor-not-allowed disabled:opacity-60",
  // Chrome paints autofilled fields its own colours.
  "autofill:shadow-[inset_0_0_0_1000px_var(--background)] autofill:[-webkit-text-fill-color:var(--foreground)]",
)

export const TextInput = ({ className, ...props }: InputHTMLAttributes<HTMLInputElement>) => (
  <input className={clsx(FIELD, className)} {...props} />
)

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block space-y-1.5">
      <span className="block text-xs font-medium">{label}</span>
      {children}
      {hint && <span className="block text-xs leading-5 text-muted-foreground">{hint}</span>}
    </label>
  )
}

/** A submitted form's fields by name, trimmed. The browser stays on the page. */
export function fields(event: FormEvent<HTMLFormElement>) {
  event.preventDefault()
  return Object.fromEntries([...new FormData(event.currentTarget)].map(([name, value]) => [name, String(value).trim()]))
}

/** A page of the app: its title row, then its content scrolling under it. */
export function Page({
  title,
  description,
  actions,
  children,
}: {
  title: ReactNode
  description: ReactNode
  actions?: ReactNode
  children: ReactNode
}) {
  return (
    <>
      <header className="shrink-0 px-5 pt-8 pb-6 sm:px-8 sm:pt-12 sm:pb-7">
        <div className="mx-auto flex max-w-5xl flex-col gap-4 sm:flex-row sm:items-end sm:justify-between sm:gap-6">
          <div className="min-w-0">
            <h1 className="flex items-center gap-2.5 text-[28px] leading-snug font-semibold tracking-tight">{title}</h1>
            <div className="mt-1.5 text-[13px] text-muted-foreground">{description}</div>
          </div>
          <div className="flex shrink-0 gap-1.5 self-start pb-1">{actions}</div>
        </div>
      </header>
      <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-16 [scrollbar-gutter:stable] sm:px-8">
        <div className="mx-auto max-w-5xl space-y-8">{children}</div>
      </div>
    </>
  )
}
