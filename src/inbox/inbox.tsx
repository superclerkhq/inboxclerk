import { MagnifyingGlass } from "@phosphor-icons/react"
import { keepPreviousData, useInfiniteQuery, useQuery } from "@tanstack/react-query"
import { Link, useNavigate, useSearch } from "@tanstack/react-router"
import { clsx } from "clsx"

import { accountsQuery, superclerk, useDebounced } from "@/api"
import { AppList, Avatar, chipClass, Empty, Loading, Logo, Mark, More } from "@/components/ui"
import { Customer } from "@/inbox/customer"
import { Thread } from "@/inbox/thread"
import { accountKey, ago, conversationName, rowNote } from "@/lib/inbox"

const VIEWS = [
  { view: "needs_you", name: "Needs you", count: "needsYou" },
  { view: "ai", name: "Handled by AI", count: "handledByAI" },
  { view: "all", name: "All", count: null },
] as const

const EMPTY = {
  needs_you: ["Nothing needs you", "Handoffs, and customers no AI answers, show up here."],
  ai: ["The AI isn't answering anyone", "New conversations the AI answers show up here."],
  all: ["No conversations yet", "Conversations with your customers show up here."],
}

/** The conversations, and the open one beside them with its customer. A phone shows one at a time. */
export function Inbox() {
  const { conversation } = useSearch({ from: "/" })
  return (
    <div className="flex min-h-0 min-w-0 flex-1">
      <Conversations className={clsx(conversation && "max-md:hidden")} />
      {conversation ? (
        <>
          {/* Keyed by conversation, so a half-written reply never carries over to the next customer. */}
          <Thread key={conversation} conversationID={conversation} />
          <Customer conversationID={conversation} />
        </>
      ) : (
        <div className="m-auto flex flex-col items-center gap-3 px-6 text-center max-md:hidden">
          <Mark className="size-8 text-muted-foreground/40" />
          <Empty title="Pick a conversation">
            <p>The AI answers first. Conversations it hands to you wait under Needs you, from every channel:</p>
            <p className="mt-4">
              <AppList />
            </p>
          </Empty>
        </div>
      )}
    </div>
  )
}

/** Conversations with people outside the workspace, newest activity first: those waiting on a person, or all of them. */
function Conversations({ className }: { className?: string }) {
  const search = useSearch({ from: "/" })
  const navigate = useNavigate()
  const view = search.view ?? "needs_you"
  const [connectionID, providerAccountID] = search.channel?.split(/:(.+)/) ?? []
  const conversations = useInfiniteQuery({
    queryKey: ["conversations", view, search.channel, search.q],
    queryFn: async ({ pageParam }) =>
      (
        await superclerk.conversations.list({
          view,
          connectionID,
          providerAccountID,
          search: search.q,
          limit: 50,
          cursor: pageParam,
        })
      ).body,
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (page) => page.nextCursor ?? undefined,
    placeholderData: keepPreviousData,
    // New conversations show up within 15 seconds.
    refetchInterval: 15_000,
  })
  const searchFor = useDebounced((q: string) =>
    navigate({ to: "/", search: (current) => ({ ...current, q: q || undefined }), replace: true }),
  )
  const accounts = useQuery(accountsQuery).data ?? []
  const scope = accounts.find((account) => accountKey(account) === search.channel)
  // The views count what waits in them, on the account shown or on every account in the Inbox.
  const counted = scope ? [scope] : accounts.filter((account) => account.listed !== null)
  const items = conversations.data?.pages.flatMap((page) => page.items)
  const [title, hint] = search.q ? ["No matching conversations", "Try other words or another view."] : EMPTY[view]
  return (
    <section
      aria-label="Conversations"
      className={clsx(
        "flex min-h-0 w-full flex-col md:w-80 md:shrink-0 md:shadow-[inset_-0.5px_0_0_var(--chrome-edge)]",
        className,
      )}
    >
      <header className="shrink-0 space-y-2 px-3 pt-3 pb-2">
        <h1 className="flex h-7 min-w-0 items-center gap-2 px-1 text-[15px] font-semibold tracking-[-0.01em]">
          {scope && <Logo appID={scope.appID} alt="" />}
          <span dir="auto" className="truncate">
            {scope?.label ?? "All channels"}
          </span>
        </h1>
        <label className="relative block">
          <MagnifyingGlass className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
          {/* Keyed by channel: another channel from the sidebar starts without the search, and so does this box. */}
          <input
            key={search.channel}
            type="search"
            aria-label="Search conversations"
            placeholder="Search conversations"
            defaultValue={search.q}
            onChange={(event) => searchFor(event.target.value)}
            className="h-8 w-full rounded-[10px] bg-foreground/[0.04] pr-2 pl-8 text-[13px] outline-none placeholder:text-muted-foreground focus-visible:bg-foreground/[0.06] max-sm:text-base"
          />
        </label>
        <div role="group" aria-label="Show" className="flex gap-1">
          {VIEWS.map((item) => {
            const count = item.count && counted.reduce((sum, account) => sum + (account.listed?.[item.count] ?? 0), 0)
            return (
              <Link
                key={item.view}
                to="/"
                search={{ ...search, view: item.view === "needs_you" ? undefined : item.view, conversation: undefined }}
                replace
                aria-current={view === item.view}
                className={clsx(chipClass(view === item.view), "h-7 px-2.5")}
              >
                {item.name}
                {count ? <span className="tabular-nums opacity-60">{count}</span> : null}
              </Link>
            )
          })}
        </div>
      </header>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-2 pb-2">
        {items ? (
          items.length === 0 ? (
            <Empty title={title}>{hint}</Empty>
          ) : (
            <ul className="flex flex-col gap-px">
              {items.map((conversation) => {
                const name = conversationName(conversation)
                const note = rowNote(conversation)
                const handedOff = conversation.responder.kind === "handed_off" && conversation.responder.reason
                return (
                  <li key={conversation.id}>
                    <Link
                      to="/"
                      search={{ ...search, conversation: conversation.id }}
                      aria-current={conversation.id === search.conversation ? "page" : undefined}
                      className="flex min-w-0 items-center gap-2.5 rounded-[10px] px-2 py-2 hover:bg-foreground/[0.04] aria-[current=page]:bg-foreground/[0.06]"
                    >
                      <Avatar
                        name={name}
                        seed={conversation.contactID ?? conversation.id}
                        appID={conversation.appID}
                        className="size-8"
                      />
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center gap-2">
                          <span
                            dir="auto"
                            className={clsx(
                              "min-w-0 flex-1 truncate text-[13px]",
                              conversation.needsYou ? "font-semibold" : "font-medium",
                            )}
                          >
                            {name}
                          </span>
                          <span className="shrink-0 text-[11px] text-muted-foreground tabular-nums">
                            {ago(conversation.lastActivityAt)}
                          </span>
                        </span>
                        <span className="mt-0.5 flex items-center gap-2">
                          <span
                            dir="auto"
                            className={clsx(
                              "min-w-0 flex-1 truncate text-xs",
                              conversation.needsYou ? "text-foreground/80" : "text-muted-foreground",
                            )}
                          >
                            {note && <span className="font-medium text-foreground/75">{note} · </span>}
                            {handedOff || conversation.preview || `${conversation.accountLabel} conversation`}
                          </span>
                          {conversation.needsYou && (
                            <span title="Needs you" className="size-2 shrink-0 rounded-full bg-brand" />
                          )}
                        </span>
                      </span>
                    </Link>
                  </li>
                )
              })}
            </ul>
          )
        ) : (
          <Loading query={conversations} />
        )}
        <More query={conversations} />
      </div>
    </section>
  )
}
