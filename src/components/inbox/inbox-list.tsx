import { useRef, useState } from "react"
import { useQuery } from "@tanstack/react-query"
import { Link } from "@tanstack/react-router"
import { ChatCircleText, MagnifyingGlass, X } from "@phosphor-icons/react"

import { EmptyState } from "@/components/common/empty-state"
import { SHELF_ENTER, SHELF_ROW_ACTIVE } from "@/components/shelf-link"
import { PRESS } from "@/components/ui/styles"
import { t } from "@/lib/i18n"
import { accountKey, accountsQuery, appLogo, useConversations, type Conversation, type InboxView } from "@/lib/inbox"
import { cn } from "@/lib/utils"
import { hiddenLabel } from "./conversation-status"
import { ConversationAvatar, formatTime, formatUpcoming, List } from "./ui"

// Who has to act decides where a conversation waits: on a person, with the AI, or neither, in All alone.
const tabs: ReadonlyArray<{ value: InboxView; label: string }> = [
  { value: "needs_you", label: t("Needs you") },
  { value: "ai", label: t("Handled by AI") },
  { value: "all", label: t("All") },
]

const emptyStates: Record<InboxView, { title: string; description: string }> = {
  needs_you: {
    title: t("Nothing needs you"),
    description: t("Conversations the AI hands over, or that you take over, show up here."),
  },
  ai: {
    title: t("The AI is not answering anyone"),
    description: t("New conversations the AI answers show up here."),
  },
  all: { title: t("No conversations yet"), description: t("Conversations with your customers will appear here.") },
}

/** A person, not the AI, answers the conversation's customer next. */
function personAnswers(conversation: Conversation) {
  const kind = conversation.responder.kind
  return kind === "handed_off" || kind === "team" || kind === "paused" || kind === "testers_only" || kind === "ai_off"
}

// One word or two before the last message, only when the row is not simply the AI answering an open conversation.
function rowNote(conversation: Conversation): { text: string; attention: boolean } | undefined {
  const responder = conversation.responder
  if (responder.kind === "off") return { text: t("Off"), attention: false }
  if (conversation.status === "resolved") return { text: t("Resolved"), attention: false }
  if (conversation.status === "waiting") return { text: hiddenLabel(conversation), attention: false }
  if (responder.kind === "handed_off") return { text: t("Handed off"), attention: true }
  if (responder.kind === "team") return { text: t("Your team"), attention: false }
  if (responder.kind === "paused")
    return { text: t("AI back at {time}", { time: formatUpcoming(Date.parse(responder.until)) }), attention: false }
  if (responder.kind === "testers_only") return { text: t("Channel in testing"), attention: false }
  if (responder.kind === "ai_off") return { text: t("AI off"), attention: true }
  return undefined
}

/** Conversations with people outside the workspace, newest activity first, beside the one that's open. */
export function InboxList({
  view,
  search,
  channel,
  selected,
  onViewChange,
  onSearchChange,
  className,
}: {
  view: InboxView
  search: string
  // The account the list shows, by its key; every account without it.
  channel: string | undefined
  selected: string | undefined
  onViewChange: (view: InboxView) => void
  onSearchChange: (search: string) => void
  className?: string
}) {
  const conversations = useConversations({ view, search, channel })
  const accounts = useQuery(accountsQuery).data ?? []
  const listed = accounts.filter((account) => account.listed !== null)
  const scope = channel === undefined ? undefined : accounts.find((account) => accountKey(account) === channel)
  // The views count what waits in them, on the account shown or on every account.
  const counted = scope ? [scope] : listed
  const counts: Record<InboxView, number> = {
    needs_you: counted.reduce((sum, account) => sum + (account.listed?.needsYou ?? 0), 0),
    ai: counted.reduce((sum, account) => sum + (account.listed?.handledByAI ?? 0), 0),
    all: 0,
  }
  const items = conversations.data?.pages.flatMap((page) => page.items) ?? []
  // Search is a mode: a search the link carries opens it, and clearing the text keeps it open.
  const [searchOpen, setSearchOpen] = useState(() => search !== "")
  const searching = searchOpen || search !== ""
  const searchButton = useRef<HTMLButtonElement>(null)
  const closeSearch = () => {
    setSearchOpen(false)
    onSearchChange("")
    searchButton.current?.focus()
  }
  const logo = scope ? appLogo(scope.appID) : undefined
  return (
    <section
      aria-label={t("Conversations")}
      className={cn("flex min-h-0 w-full flex-col md:w-80 md:shrink-0 md:hairline-e", className)}
    >
      <header className="shrink-0">
        <div className="flex h-[52px] items-center gap-1 ps-4 pe-3">
          <h1 className="me-auto flex min-w-0 items-center gap-2 text-[15px] font-semibold tracking-[-0.01em] text-foreground/90 dark:text-foreground">
            {logo ? <img src={logo} alt="" className="size-4 shrink-0 object-contain" /> : null}
            <span className="bidi-auto min-w-0 truncate">{scope ? scope.label : t("All channels")}</span>
          </h1>
          <button
            ref={searchButton}
            type="button"
            aria-label={t("Search conversations")}
            aria-pressed={searching}
            onClick={() => (searching ? closeSearch() : setSearchOpen(true))}
            className={cn(
              "flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-md text-muted-foreground/85",
              PRESS,
              "hover:bg-foreground/[0.05] hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              searching && "bg-foreground/[0.06] text-foreground",
            )}
          >
            <MagnifyingGlass size={16} aria-hidden />
          </button>
        </div>
        {searching && <InboxSearch value={search} onChange={onSearchChange} onClose={closeSearch} />}
        <div role="group" aria-label={t("Show")} className="flex gap-0.5 px-2 pb-2 pt-1">
          {tabs.map((tab) => (
            <button
              key={tab.value}
              type="button"
              aria-pressed={view === tab.value}
              onClick={() => onViewChange(tab.value)}
              className={cn(
                "flex h-9 cursor-pointer items-center gap-1.5 rounded-[10px] px-2 text-[13px] sm:h-7",
                PRESS,
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
                view === tab.value
                  ? cn(SHELF_ROW_ACTIVE, "font-medium")
                  : "text-muted-foreground hover:bg-foreground/[0.04] hover:text-foreground",
              )}
            >
              {tab.label}
              {counts[tab.value] > 0 ? (
                <span className="text-[12px] font-normal tabular-nums text-muted-foreground">{counts[tab.value]}</span>
              ) : null}
            </button>
          ))}
        </div>
      </header>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
        <List
          query={conversations}
          loading={t("Loading conversations")}
          fallback={t("Could not load conversations")}
          count={items.length}
          className="flex flex-col gap-px px-2 pb-2"
          empty={
            <EmptyState
              icon={<ChatCircleText size={26} weight="duotone" />}
              title={search ? t("No matching conversations") : emptyStates[view].title}
              description={search ? t("Try a different search or tab.") : emptyStates[view].description}
            />
          }
        >
          {items.map((conversation) => (
            <InboxRow
              key={conversation.id}
              conversation={conversation}
              selected={conversation.id === selected}
              view={view}
              search={search}
              channel={channel}
            />
          ))}
        </List>
      </div>
    </section>
  )
}

/** The list's search field: an opened search takes focus, and Escape or the toggle closes it and drops the query. */
function InboxSearch({
  value,
  onChange,
  onClose,
}: {
  value: string
  onChange: (value: string) => void
  onClose: () => void
}) {
  const input = useRef<HTMLInputElement>(null)
  return (
    <div className={cn("relative mx-2 mb-1", SHELF_ENTER)}>
      <MagnifyingGlass
        size={16}
        aria-hidden
        className="pointer-events-none absolute start-2 top-1/2 -translate-y-1/2 text-muted-foreground/85"
      />
      <input
        ref={input}
        type="search"
        aria-label={t("Search conversations")}
        placeholder={t("Search conversations")}
        autoFocus={value === ""}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={(event) => {
          if (event.key !== "Escape") return
          event.preventDefault()
          onClose()
        }}
        className="h-10 w-full rounded-[10px] bg-foreground/[0.04] ps-8 pe-8 text-base text-foreground outline-none placeholder:text-muted-foreground/85 focus-visible:bg-foreground/[0.06] sm:h-[30px] sm:text-[14px] [&::-webkit-search-cancel-button]:appearance-none"
      />
      {value && (
        <button
          type="button"
          aria-label={t("Clear search")}
          onClick={() => {
            onChange("")
            input.current?.focus()
          }}
          className="absolute end-1 top-1/2 flex size-8 -translate-y-1/2 cursor-pointer items-center justify-center rounded-md text-muted-foreground/85 transition-colors hover:bg-foreground/[0.06] hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:size-6"
        >
          <X size={12} weight="bold" aria-hidden />
        </button>
      )}
    </div>
  )
}

function InboxRow({
  conversation,
  selected,
  view,
  search,
  channel,
}: {
  conversation: Conversation
  selected: boolean
  view: InboxView
  search: string
  channel: string | undefined
}) {
  const note = rowNote(conversation)
  // The customer waits on a person: what the AI is still answering, or what is later or done, owes nobody a reply.
  const waiting = conversation.needsReply && conversation.status === "open" && personAnswers(conversation)
  return (
    <Link
      to="/"
      search={{
        view: view === "needs_you" ? undefined : view,
        q: search || undefined,
        channel,
        conversation: conversation.id,
      }}
      aria-current={selected ? "page" : undefined}
      className={cn(
        "flex min-w-0 items-center gap-2.5 rounded-[10px] px-2 py-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
        selected ? SHELF_ROW_ACTIVE : "hover:bg-foreground/[0.04]",
      )}
    >
      <ConversationAvatar
        name={conversation.contactName ?? conversation.title}
        seed={conversation.contactID ?? conversation.id}
        appID={conversation.appID}
        className="size-8"
      />
      <span className="min-w-0 flex-1">
        <span className="flex min-w-0 items-center gap-2">
          <span
            className={cn(
              "bidi-auto min-w-0 flex-1 truncate text-[13px] text-foreground",
              waiting ? "font-semibold" : "font-medium",
            )}
          >
            {conversation.title}
          </span>
          <span className="shrink-0 text-[11px] tabular-nums text-muted-foreground">
            {formatTime(Date.parse(conversation.lastActivityAt))}
          </span>
        </span>
        <span className="mt-0.5 flex min-w-0 items-center gap-2">
          <span
            className={cn("min-w-0 flex-1 truncate text-xs", waiting ? "text-foreground/80" : "text-muted-foreground")}
          >
            {note ? (
              <span
                className={cn(
                  "font-medium",
                  note.attention ? "text-amber-700 dark:text-amber-300" : "text-foreground/75",
                )}
              >
                {note.text} ·{" "}
              </span>
            ) : null}
            <span className="bidi-auto">
              {conversation.responder.kind === "handed_off"
                ? conversation.responder.reason
                : (conversation.preview ?? t("{account} conversation", { account: conversation.accountLabel }))}
            </span>
          </span>
          {waiting ? (
            <span title={t("Waiting for your reply")} className="size-2 shrink-0 rounded-full bg-brand">
              <span className="sr-only">{t("Waiting for your reply")}</span>
            </span>
          ) : null}
        </span>
      </span>
    </Link>
  )
}
