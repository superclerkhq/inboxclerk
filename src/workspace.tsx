import { AddressBook, BellRinging, ChatsCircle, PlugsConnected, Tray } from "@phosphor-icons/react"
import { useQuery, useQueryClient } from "@tanstack/react-query"
import { Link, useSearch } from "@tanstack/react-router"
import { useEffect, useRef, useState, useSyncExternalStore } from "react"

import { accountsQuery } from "@/api"
import { Channels } from "@/channels/channels"
import { chipClass, Logo, Wordmark } from "@/components/ui"
import { Contacts } from "@/contacts/contacts"
import { Inbox } from "@/inbox/inbox"
import { accountKey } from "@/lib/inbox"

const PAGES = [
  { page: undefined, name: "Inbox", Icon: Tray },
  { page: "contacts", name: "Contacts", Icon: AddressBook },
  { page: "channels", name: "Channels", Icon: PlugsConnected },
] as const

const SHELF_ROW =
  "flex h-[30px] items-center gap-2 rounded-[10px] px-2 text-sm text-foreground/90 hover:bg-foreground/[0.04] hover:text-foreground aria-[current=page]:bg-foreground/[0.06]"

function SignedIn({ workspace, className }: { workspace: string; className: string }) {
  return (
    <form method="post" action="/oauth/signout" className={className}>
      <p className="truncate" title={workspace}>
        Signed in to <span className="font-medium text-foreground">{workspace}</span>
      </p>
      <button type="submit" className="cursor-pointer pt-1.5 hover:text-foreground">
        Sign out
      </button>
    </form>
  )
}

/** Why a read on screen failed while it still shows what it read before, so an old answer never passes for a new one. */
function useStale() {
  const cache = useQueryClient().getQueryCache()
  return useSyncExternalStore(
    (onChange) => cache.subscribe(onChange),
    () =>
      cache
        .getAll()
        .find((query) => query.isActive() && query.state.status === "error" && query.state.data !== undefined)?.state
        .error?.message,
  )
}

/** The app once this browser is signed in to `workspace`. It loads only then, so the landing page stays light. */
export default function Workspace({ workspace }: { workspace: string }) {
  const search = useSearch({ from: "/" })
  const stale = useStale()
  const accounts = useQuery(accountsQuery)
  const listed = accounts.data?.filter((account) => account.listed !== null) ?? []
  const waiting = listed.reduce((sum, account) => sum + account.listed!.needsYou, 0)
  // Phones' browsers have no notices outside an installed app.
  const [alerts, setAlerts] = useState(() => ("Notification" in window ? Notification.permission : "denied"))
  const before = useRef(waiting)
  // The browser's tab says how many conversations wait on a person, and one more, while you're in another tab, pops up
  // a notice where you allowed them.
  useEffect(() => {
    document.title = waiting > 0 ? `(${waiting}) Inboxclerk` : "Inboxclerk"
    if (alerts === "granted" && document.hidden && waiting > before.current)
      navigator.serviceWorker.ready.then((worker) =>
        worker.showNotification("A customer needs you", {
          body: waiting === 1 ? "1 conversation waits on you." : `${waiting} conversations wait on you.`,
          icon: "/favicon.svg",
          tag: "needs-you",
        }),
      )
    before.current = waiting
  }, [waiting, alerts])
  // With no account in the Inbox there's nothing to list, so the Inbox opens on connecting one.
  const page = search.page ?? (accounts.data && listed.length === 0 ? "channels" : "inbox")
  return (
    <div className="app-viewport flex overflow-hidden pt-[env(safe-area-inset-top)]">
      <aside className="hidden w-60 shrink-0 flex-col bg-shelf text-xs text-muted-foreground shadow-[inset_-0.5px_0_0_var(--chrome-edge)] sm:flex">
        <Link to="/" search={{}} className="flex h-12 shrink-0 items-center px-4 text-foreground">
          <Wordmark />
        </Link>
        <nav aria-label="Inboxclerk" className="flex min-h-0 flex-1 flex-col gap-px overflow-y-auto px-2 pb-2">
          {PAGES.map(({ page: to, name, Icon }) => (
            <Link
              key={name}
              to="/"
              search={{ page: to }}
              aria-current={(to ?? "inbox") === page ? "page" : undefined}
              className={SHELF_ROW}
            >
              <Icon className="size-4 text-muted-foreground" />
              <span className="flex-1">{name}</span>
              {to === undefined && waiting > 0 && (
                <span className="text-xs text-muted-foreground tabular-nums">{waiting}</span>
              )}
            </Link>
          ))}
          {/* Each account in the Inbox, with how many of its conversations wait on a person. */}
          {listed.length > 1 && (
            <ul aria-label="Channels" className="mt-4 flex flex-col gap-px">
              {[undefined, ...listed].map((account) => {
                const key = account && accountKey(account)
                return (
                  <li key={key ?? "all"}>
                    <Link
                      to="/"
                      search={{ view: search.view, channel: key }}
                      aria-current={page === "inbox" && search.channel === key ? "page" : undefined}
                      className={SHELF_ROW}
                    >
                      {account ? (
                        <Logo appID={account.appID} alt="" />
                      ) : (
                        <ChatsCircle className="size-4 text-muted-foreground" />
                      )}
                      <span dir="auto" className="min-w-0 flex-1 truncate">
                        {account?.label ?? "All channels"}
                      </span>
                      {account && account.listed!.needsYou > 0 && (
                        <span className="text-xs text-muted-foreground tabular-nums">{account.listed!.needsYou}</span>
                      )}
                    </Link>
                  </li>
                )
              })}
            </ul>
          )}
        </nav>
        {alerts === "default" && (
          <button
            type="button"
            onClick={async () => {
              await navigator.serviceWorker.register("/sw.js")
              setAlerts(await Notification.requestPermission())
            }}
            className="mx-2 flex cursor-pointer items-center gap-2 rounded-[10px] px-2 py-1.5 text-left hover:bg-foreground/[0.04] hover:text-foreground"
          >
            <BellRinging className="size-4 shrink-0" />
            Alert me when a customer needs me
          </button>
        )}
        <SignedIn workspace={workspace} className="px-4 pt-3" />
        <a
          href="https://github.com/superclerkhq/inboxclerk"
          target="_blank"
          rel="noreferrer"
          className="px-4 py-3 hover:text-foreground"
        >
          Open source, on the Superclerk API
        </a>
      </aside>
      <main className="flex min-h-0 min-w-0 flex-1 flex-col">
        {stale && (
          <p
            role="status"
            className="shrink-0 bg-amber-500/10 px-4 py-1.5 text-center text-xs text-amber-800 dark:text-amber-200"
          >
            What you see may be out of date. The last refresh failed: {stale}
          </p>
        )}
        {/* Phones have no sidebar; an open conversation or contact takes the whole screen, with its own way back. */}
        {!search.conversation && !search.contact && (
          <nav
            aria-label="Inboxclerk"
            className="flex shrink-0 items-center gap-1.5 overflow-x-auto px-3 py-2 sm:hidden"
          >
            {PAGES.map(({ page: to, name }) => (
              <Link key={name} to="/" search={{ page: to }} className={chipClass((to ?? "inbox") === page)}>
                {name}
                {to === undefined && waiting > 0 && <span className="tabular-nums opacity-70">{waiting}</span>}
              </Link>
            ))}
            <form method="post" action="/oauth/signout" className="ml-auto">
              <button
                type="submit"
                title={`Signed in to ${workspace}`}
                className="cursor-pointer px-2 text-xs text-muted-foreground hover:text-foreground"
              >
                Sign out
              </button>
            </form>
          </nav>
        )}
        {{ inbox: <Inbox />, contacts: <Contacts />, channels: <Channels /> }[page]}
      </main>
    </div>
  )
}
