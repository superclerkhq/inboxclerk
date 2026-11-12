import { ArrowClockwise, CircleNotch, User, WarningCircle } from "@phosphor-icons/react"
import type { ReactNode } from "react"

import type { Contact } from "@superclerk/sdk"
import { Button } from "@/components/common/button"
import { LoadingState } from "@/components/common/empty-state"
import { errorMessage } from "@/lib/errors"
import { t } from "@/lib/i18n"
import { appLogo } from "@/lib/inbox"
import { cn } from "@/lib/utils"

// The pieces Superclerk's Inbox and CRM share, as they look there.

const RECORD_HUES = [264, 292, 330, 15, 45, 145, 185, 225] as const

/** One of a few hues, the same for the same person every time. */
function recordHue(seed: string) {
  let hash = 0
  for (let index = 0; index < seed.length; index++) hash = (hash * 31 + seed.charCodeAt(index)) >>> 0
  return RECORD_HUES[hash % RECORD_HUES.length]!
}

function initials(name: string) {
  const words = name.trim().split(/\s+/).filter(Boolean)
  if (words.length === 0) return "?"
  return `${words[0]?.[0] ?? ""}${words.length > 1 ? (words.at(-1)?.[0] ?? "") : ""}`.toUpperCase()
}

export function Avatar({ name, seed, className }: { name: string; seed?: string; className?: string }) {
  const tint = `oklch(0.62 0.16 ${recordHue(seed ?? name)})`
  return (
    <span
      aria-hidden
      style={{
        backgroundColor: `color-mix(in oklch, ${tint} 15%, transparent)`,
        color: `color-mix(in oklch, ${tint} 78%, var(--foreground))`,
      }}
      className={cn("flex size-9 shrink-0 items-center justify-center rounded-md text-[11px] font-semibold", className)}
    >
      {name.trim() ? initials(name) : <User size={16} weight="duotone" />}
    </span>
  )
}

/** Who the conversation is with, wearing the logo of the app it came through. */
export function ConversationAvatar({
  name,
  seed,
  appID,
  className,
}: {
  name: string
  seed: string
  appID: string
  className?: string
}) {
  const logo = appLogo(appID)
  return (
    <span className={cn("relative shrink-0", className)}>
      {/* Initials come from letters alone, so "@ada.l" reads A and a bare phone number shows the person glyph. */}
      <Avatar name={name.replace(/[^\p{L}\s]/gu, "")} seed={seed} className="size-full rounded-[9px] text-[11px]" />
      {logo ? (
        <img
          src={logo}
          alt=""
          className="absolute -bottom-0.5 -end-0.5 size-3.5 rounded-[4px] bg-background object-contain ring-2 ring-background"
        />
      ) : null}
    </span>
  )
}

/** The way to reach a contact first: email, then phone, then the app they wrote from. */
export function primaryIdentity(contact: Pick<Contact, "identities">) {
  const identity =
    contact.identities.find((candidate) => candidate.kind === "email") ??
    contact.identities.find((candidate) => candidate.kind === "phone") ??
    contact.identities.find((candidate) => candidate.kind === "provider_user")
  if (!identity) return t("No email or phone")
  if (identity.kind !== "provider_user") return identity.value
  if (identity.provider === "telegram") return t("Telegram contact")
  if (identity.provider === "instagram") return t("Instagram contact")
  return t("Channel contact")
}

export function formatTime(timestamp: number) {
  const elapsed = Date.now() - timestamp
  if (elapsed < 60_000) return t("Now")
  if (elapsed < 3_600_000) return t("{minutes}m", { minutes: Math.floor(elapsed / 60_000) })
  if (elapsed < 86_400_000) return t("{hours}h", { hours: Math.floor(elapsed / 3_600_000) })
  if (elapsed < 604_800_000) return t("{days}d", { days: Math.floor(elapsed / 86_400_000) })
  return new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric" }).format(timestamp)
}

export function formatDateTime(timestamp: number) {
  return new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric",
    year: new Date(timestamp).getFullYear() === new Date().getFullYear() ? undefined : "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(timestamp)
}

/** A time in the coming days as people say it: the time alone today, with its weekday this week, else its date. */
export function formatUpcoming(timestamp: number) {
  const day = (date: Date) => new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime()
  const daysAhead = Math.round((day(new Date(timestamp)) - day(new Date())) / 86_400_000)
  if (daysAhead < 0 || daysAhead > 6) return formatDateTime(timestamp)
  return new Intl.DateTimeFormat(undefined, {
    weekday: daysAhead === 0 ? undefined : "short",
    hour: "numeric",
    minute: "2-digit",
  }).format(timestamp)
}

export function LoadMore({
  loading,
  onClick,
  label = t("Load more"),
}: {
  loading: boolean
  onClick: () => void
  label?: string
}) {
  return (
    <div className="flex justify-center p-3">
      <Button type="button" variant="ghost" size="sm" disabled={loading} onClick={onClick}>
        {loading ? <CircleNotch size={13} className="animate-spin" /> : null}
        {label}
      </Button>
    </div>
  )
}

type ListQuery = {
  isPending: boolean
  isError: boolean
  error: unknown
  hasNextPage: boolean
  isFetchingNextPage: boolean
  refetch: () => Promise<unknown>
  fetchNextPage: () => Promise<unknown>
}

/** A list's loading, its error with a retry, its empty state, its rows and its next page. */
export function List({
  query,
  loading,
  fallback,
  empty,
  count,
  className,
  children,
}: {
  query: ListQuery
  loading: string
  fallback: string
  empty: ReactNode
  count: number
  className?: string
  children: ReactNode
}) {
  if (query.isPending) return <LoadingState message={loading} />
  if (query.isError)
    return (
      <div role="alert" className="flex min-h-32 flex-col items-center justify-center gap-2 px-5 text-center">
        <WarningCircle size={20} weight="duotone" className="text-destructive" />
        <p className="max-w-md text-xs text-destructive">{errorMessage(query.error, fallback)}</p>
        <Button type="button" variant="ghost" size="sm" onClick={() => void query.refetch()}>
          <ArrowClockwise size={13} weight="bold" />
          {t("Retry")}
        </Button>
      </div>
    )
  return (
    <>
      {count === 0 ? empty : <div className={className}>{children}</div>}
      {query.hasNextPage ? (
        <LoadMore loading={query.isFetchingNextPage} onClick={() => void query.fetchNextPage()} />
      ) : null}
    </>
  )
}

export function MutationError({ error }: { error: unknown }) {
  if (!error) return null
  return (
    <p role="alert" className="text-xs leading-5 text-destructive">
      {errorMessage(error, t("The change could not be saved"))}
    </p>
  )
}

/** A note pinned under a conversation's header, in line with its messages. `attention` marks one to act on. */
export function ThreadNotice({ attention = false, children }: { attention?: boolean; children: ReactNode }) {
  return (
    <div className="mx-auto mb-2 w-full max-w-3xl px-4 sm:px-6">
      <div
        role="status"
        className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-xl bg-foreground/[0.035] px-3.5 py-2.5 text-[13px] text-foreground/80"
      >
        {attention ? (
          <span aria-hidden className="mt-[7px] size-1.5 shrink-0 self-start rounded-full bg-amber-500" />
        ) : null}
        {children}
      </div>
    </div>
  )
}
