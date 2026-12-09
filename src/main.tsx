import "@fontsource/inter/latin-400.css"
import "@fontsource/inter/latin-500.css"
import "@fontsource/inter/latin-600.css"
import "@fontsource/jetbrains-mono/latin-400.css"
import "@fontsource/outfit/latin-600.css"
import "./index.css"

import { MutationCache, QueryClient, QueryClientProvider, useQuery } from "@tanstack/react-query"
import { createRootRoute, createRoute, createRouter, RouterProvider, useSearch } from "@tanstack/react-router"
import { lazy, StrictMode, Suspense } from "react"
import { createRoot } from "react-dom/client"

import { Landing } from "@/components/landing"
import { Loading } from "@/components/ui"

// The app loads only once signed in, so the landing page stays light. It is no route, so it is React's own lazy
// component inside Suspense.
const Workspace = lazy(() => import("@/workspace"))

// iOS Safari ignores interactive-widget=resizes-content, so the frame follows the visual viewport instead.
const viewport = window.visualViewport!
const followViewport = () => {
  if (viewport.scale !== 1) return
  document.documentElement.style.setProperty("--app-viewport-top", `${viewport.offsetTop}px`)
  document.documentElement.style.setProperty("--app-viewport-height", `${viewport.height}px`)
}
followViewport()
viewport.addEventListener("resize", followViewport)
viewport.addEventListener("scroll", followViewport)

/** The app once this browser is signed in to Superclerk, and the landing page before. */
function Home() {
  const { problem } = useSearch({ from: "/" })
  const session = useQuery({
    queryKey: ["session"],
    queryFn: async (): Promise<{ workspace: string | null }> => (await fetch("/api/session")).json(),
    refetchInterval: false,
  })
  if (!session.data) return <Loading query={session} />
  const { workspace } = session.data
  if (!workspace) return <Landing problem={problem} />
  return (
    <Suspense fallback={<Loading query={session} />}>
      <Workspace workspace={workspace} />
    </Suspense>
  )
}

const text = (value: unknown) => (typeof value === "string" && value !== "" ? value : undefined)
const oneOf = <T extends string>(value: unknown, values: readonly T[]) => values.find((item) => item === value)

const root = createRootRoute()
const home = createRoute({
  getParentRoute: () => root,
  path: "/",
  validateSearch: (
    search,
  ): {
    page?: "contacts" | "channels"
    // The Inbox opens on Needs you, so only the other views are named in the link.
    view?: "ai" | "all"
    // The account the Inbox shows, by its accountKey; every account without it.
    channel?: string
    conversation?: string
    contact?: string
    q?: string
    stage?: string
    tag?: string
    archived?: true
    connect_error?: string
    // Why signing in or out went wrong, as the server sent the browser back.
    problem?: string
  } => ({
    page: oneOf(search.page, ["contacts", "channels"]),
    view: oneOf(search.view, ["ai", "all"]),
    channel: text(search.channel),
    conversation: text(search.conversation),
    contact: text(search.contact),
    q: text(search.q),
    stage: text(search.stage),
    tag: text(search.tag),
    archived: search.archived === true || undefined,
    connect_error: text(search.connect_error),
    problem: text(search.problem),
  }),
  component: Home,
})
// Each route is its own const: built inline, a route's type would refer to the router being typed, and turn to any.
const router = createRouter({ routeTree: root.addChildren([home]) })

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router
  }
}

const queryClient: QueryClient = new QueryClient({
  // After any change, every query on screen reads again, so the page shows what Superclerk now holds.
  mutationCache: new MutationCache({ onSuccess: () => queryClient.invalidateQueries() }),
  // Customers write and the AI answers on Superclerk's side, so what's on screen reads again every 30 seconds, and the
  // open conversation faster. Superclerk gives a workspace 120 requests a minute across all its keys.
  defaultOptions: { queries: { refetchInterval: 30_000, refetchOnWindowFocus: false, retry: 1, staleTime: 2_000 } },
})

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  </StrictMode>,
)
