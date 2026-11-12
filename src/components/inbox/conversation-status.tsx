import { ArrowCounterClockwise, Check, CheckCircle, Clock } from "@phosphor-icons/react"

import { BusyButton } from "@/components/common/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { t } from "@/lib/i18n"
import type { Conversation } from "@/lib/inbox"
import { formatUpcoming } from "./ui"

/** When a hidden conversation comes back: at a time, or with the customer's next message. */
export function hiddenLabel(conversation: Pick<Conversation, "snoozedUntil">) {
  return conversation.snoozedUntil === null
    ? t("Hidden until they reply")
    : t("Hidden until {time}", { time: formatUpcoming(Date.parse(conversation.snoozedUntil)) })
}

// A hidden conversation comes back in the morning, as a mail client's snooze does.
function returnTimes(now: Date) {
  const morning = (days: number) => new Date(now.getFullYear(), now.getMonth(), now.getDate() + days, 9).getTime()
  return [
    { label: t("In 1 hour"), at: now.getTime() + 60 * 60 * 1000 },
    { label: t("Tomorrow"), at: morning(1) },
    { label: t("Next week"), at: morning((8 - now.getDay()) % 7 || 7) },
  ]
}

/** Resolve a conversation or hide it for now; a resolved one reopens. The customer's next message brings either back. */
export function ConversationStatusActions({
  conversation,
  pending,
  onChange,
}: {
  conversation: Pick<Conversation, "status" | "snoozedUntil">
  pending: boolean
  onChange: (change: Pick<Conversation, "status" | "snoozedUntil">) => void
}) {
  if (conversation.status === "resolved") {
    return (
      <span className="flex shrink-0 items-center gap-2">
        <span className="hidden items-center gap-1 text-xs text-emerald-700 sm:flex dark:text-emerald-400">
          <CheckCircle size={14} weight="fill" aria-hidden />
          {t("Resolved")}
        </span>
        <BusyButton
          type="button"
          variant="ghost"
          size="sm"
          pending={pending}
          icon={<ArrowCounterClockwise size={13} weight="bold" aria-hidden />}
          onClick={() => onChange({ status: "open", snoozedUntil: null })}
        >
          {t("Reopen")}
        </BusyButton>
      </span>
    )
  }

  const hidden = conversation.status === "waiting"
  return (
    <span className="flex shrink-0 items-center gap-1">
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button
            type="button"
            disabled={pending}
            title={hidden ? t("Change when it comes back") : t("Hide for now")}
            data-hidden={hidden}
            className="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-md px-2 text-xs font-medium text-muted-foreground transition-colors hover:bg-foreground/[0.05] hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 data-[hidden=true]:bg-foreground/[0.05] data-[hidden=true]:text-foreground"
          >
            <Clock size={14} weight={hidden ? "fill" : "regular"} aria-hidden />
            <span className="max-w-48 truncate">{hidden ? hiddenLabel(conversation) : t("Hide for now")}</span>
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="min-w-[14rem]">
          <DropdownMenuLabel>{t("Bring it back")}</DropdownMenuLabel>
          <DropdownMenuItem onSelect={() => onChange({ status: "waiting", snoozedUntil: null })}>
            {t("When they reply")}
          </DropdownMenuItem>
          {returnTimes(new Date()).map((choice) => (
            <DropdownMenuItem
              key={choice.label}
              onSelect={() => onChange({ status: "waiting", snoozedUntil: new Date(choice.at).toISOString() })}
            >
              {choice.label}
              <span className="ms-auto ps-4 text-xs text-muted-foreground">{formatUpcoming(choice.at)}</span>
            </DropdownMenuItem>
          ))}
          {hidden ? (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuItem onSelect={() => onChange({ status: "open", snoozedUntil: null })}>
                {t("Bring back now")}
              </DropdownMenuItem>
            </>
          ) : null}
        </DropdownMenuContent>
      </DropdownMenu>
      <BusyButton
        type="button"
        variant="success"
        size="sm"
        pending={pending}
        icon={<Check size={13} weight="bold" aria-hidden />}
        onClick={() => onChange({ status: "resolved", snoozedUntil: null })}
      >
        <span className="hidden sm:inline">{t("Resolve")}</span>
      </BusyButton>
    </span>
  )
}
