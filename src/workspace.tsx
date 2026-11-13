import { useQuery } from "@tanstack/react-query"
import { useNavigate, useSearch } from "@tanstack/react-router"
import { ChatsCircle, PlugsConnected, Robot, Tray } from "@phosphor-icons/react"

import { AssistantsView } from "@/components/assistants"
import { ChannelsView } from "@/components/channels"
import { EmptyState } from "@/components/common/empty-state"
import { InboxclerkMark } from "@/components/common/inboxclerk-mark"
import { InboxList } from "@/components/inbox/inbox-list"
import { ConversationPanel } from "@/components/inbox/panel"
import { Thread } from "@/components/inbox/thread"
import {
  SectionMobileNav,
  SHELF_LIST,
  SHELF_ROW,
  SHELF_ROW_ACTIVE,
  ShelfLink,
  type NavPage,
} from "@/components/shelf-link"
import { t } from "@/lib/i18n"
import { accountKey, accountsQuery, appLogo } from "@/lib/inbox"
import { cn } from "@/lib/utils"
import { Link } from "@tanstack/react-router"

/** The app once this browser is signed in to `workspace`. It loads only then, so the landing page stays light. */
export default function Workspace({ workspace }: { workspace: string }) {
  const search = useSearch({ from: "/" })
  const accounts = useQuery(accountsQuery)
  // With no account in the Inbox there's nothing to list, so the Inbox opens on connecting one.
  const empty = accounts.data !== undefined && accounts.data.every((account) => account.listed === null)
  const page = search.page ?? "inbox"
  const pages: NavPage[] = [
    { label: t("Inbox"), icon: Tray, to: "/", search: {}, active: page === "inbox" },
    { label: t("Channels"), icon: PlugsConnected, to: "/", search: { page: "channels" }, active: page === "channels" },
    { label: t("AI assistants"), icon: Robot, to: "/", search: { page: "assistants" }, active: page === "assistants" },
  ]
  return (
    <div className="app-viewport flex min-h-0 overflow-hidden bg-background pt-[env(safe-area-inset-top)] text-foreground">
      <aside className="hidden w-[240px] shrink-0 flex-col bg-shelf shadow-[inset_-0.5px_0_0_var(--chrome-edge)] sm:flex">
        <div className="wordmark flex h-12 shrink-0 items-center gap-2 px-4 text-[18px] leading-none">
          <InboxclerkMark className="size-5" />
          Inboxclerk
        </div>
        <nav aria-label={t("Inboxclerk")} className={SHELF_LIST}>
          {pages.map((entry) => (
            <ShelfLink key={entry.label} {...entry} />
          ))}
          <ChannelShelf />
        </nav>
        <p className="shrink-0 truncate px-4 pt-3 text-xs text-muted-foreground" title={workspace}>
          {t("Signed in to")} <span className="font-medium text-foreground">{workspace}</span>
        </p>
        <form method="post" action="/oauth/signout" className="shrink-0">
          <button type="submit" className="px-4 pt-1.5 text-xs text-muted-foreground hover:text-foreground">
            {t("Sign out")}
          </button>
        </form>
        <a
          href="https://github.com/superclerkhq/inboxclerk"
          target="_blank"
          rel="noreferrer"
          className="shrink-0 px-4 py-3 text-xs text-muted-foreground hover:text-foreground"
        >
          {t("Open source, on the Superclerk API")}
        </a>
      </aside>
      <main className="flex min-h-0 min-w-0 flex-1 flex-col bg-background">
        {/* A phone has no sidebar; an open conversation takes the whole screen, with its own way back. */}
        {search.conversation === undefined ? (
          <header className="flex h-12 shrink-0 items-center border-b border-border/70 px-2 sm:hidden">
            <SectionMobileNav label={t("Pages")} pages={pages} />
          </header>
        ) : null}
        {page === "channels" ? (
          <ChannelsView connectError={search.connect_error} />
        ) : page === "assistants" ? (
          <AssistantsView />
        ) : empty ? (
          <ChannelsView connectError={search.connect_error} />
        ) : (
          <InboxPage />
        )}
      </main>
    </div>
  )
}

/** Each account in the Inbox, with how many of its conversations wait on a person. */
function ChannelShelf() {
  const search = useSearch({ from: "/" })
  const listed = (useQuery(accountsQuery).data ?? []).filter((account) => account.listed !== null)
  if (listed.length < 2) return null
  const inbox = (search.page ?? "inbox") === "inbox"
  const rows = [
    { key: undefined, label: t("All channels"), logo: undefined, waiting: 0 },
    ...listed.map((account) => ({
      key: accountKey(account),
      label: account.label,
      logo: appLogo(account.appID),
      waiting: account.listed!.needsYou,
    })),
  ]
  return (
    <ul aria-label={t("Channels")} className="mt-4 flex flex-col gap-px">
      {rows.map((row) => {
        const active = inbox && search.channel === row.key
        return (
          <li key={row.key ?? "all"}>
            <Link
              to="/"
              search={{ view: search.view, channel: row.key }}
              aria-current={active ? "page" : undefined}
              className={cn(SHELF_ROW, active && SHELF_ROW_ACTIVE)}
            >
              {row.logo ? (
                <img src={row.logo} alt="" className="size-4 shrink-0 object-contain" />
              ) : (
                <ChatsCircle size={16} aria-hidden className="shrink-0 text-muted-foreground/85" />
              )}
              <span className="bidi-auto min-w-0 flex-1 truncate">{row.label}</span>
              {row.waiting > 0 ? (
                <span className="shrink-0 text-[12px] tabular-nums text-muted-foreground">{row.waiting}</span>
              ) : null}
            </Link>
          </li>
        )
      })}
    </ul>
  )
}

/** The conversations, and the open one beside them with its customer. A phone shows one at a time. */
function InboxPage() {
  const search = useSearch({ from: "/" })
  const navigate = useNavigate()
  const open = search.conversation
  return (
    <div className="relative flex min-h-0 min-w-0 flex-1">
      <InboxList
        view={search.view ?? "needs_you"}
        search={search.q ?? ""}
        channel={search.channel}
        selected={open}
        onViewChange={(view) =>
          void navigate({
            to: "/",
            search: (current) => ({ ...current, view: view === "needs_you" ? undefined : view }),
            replace: true,
          })
        }
        onSearchChange={(q) =>
          void navigate({ to: "/", search: (current) => ({ ...current, q: q || undefined }), replace: true })
        }
        className={cn(open !== undefined && "hidden md:flex")}
      />
      <div className={cn("min-h-0 min-w-0 flex-1", open !== undefined ? "flex" : "hidden md:flex")}>
        {open === undefined ? (
          <EmptyState
            className="m-auto"
            icon={<ChatsCircle size={28} weight="duotone" />}
            title={t("Pick a conversation")}
            description={t("The AI answers first. Conversations it hands to you wait under Needs you.")}
          />
        ) : (
          <>
            <Thread conversationID={open} />
            <ConversationPanel conversationID={open} />
          </>
        )}
      </div>
    </div>
  )
}
