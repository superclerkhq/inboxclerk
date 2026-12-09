import { ArrowUpRight, MagnifyingGlass, Robot } from "@phosphor-icons/react"
import { clsx } from "clsx"
import type { ReactNode } from "react"

import { Avatar, Button, chipClass, FIELD, Logo, Mark, Pill, ROW, TILE } from "@/components/ui"

// The landing page's pictures of the app, drawn with the app's own parts and one sample business: Brightside Cleaning,
// whose AI, Clerky, answers WhatsApp, Instagram, Gmail and texts. Avatar picks a tint by seed; these give Dana indigo,
// Marco green, Priya pink and Lena amber.
const DANA = { name: "Dana Lee", seed: "0", appID: "whatsapp" }
const MARCO = { name: "Marco Ruiz", seed: "5", appID: "instagram" }
const PRIYA = { name: "Priya Shah", seed: "2", appID: "gmail" }
const LENA = { name: "Lena Koch", seed: "4", appID: "telegram" }

/** A piece of the app cut off at its panel's bottom edge. It is a picture: nothing in it takes a press or focus. */
export const Screen = ({ children }: { children: ReactNode }) => (
  <div inert className="rounded-t-xl border border-b-0 border-border bg-background p-3.5 select-none">
    {children}
  </div>
)

const Value = ({ label, value, tall = false }: { label: string; value: string; tall?: boolean }) => (
  <div className="space-y-1.5">
    <p className="text-xs font-medium">{label}</p>
    <p className={clsx(FIELD, tall ? "leading-5" : "truncate")}>{value}</p>
  </div>
)

const Account = ({
  appID,
  label,
  status,
  counts,
}: {
  appID: string
  label: string
  status: string
  counts: string
}) => (
  <div className={ROW}>
    <Logo appID={appID} alt="" className="size-8 rounded-lg p-1" />
    <span className="min-w-0 flex-1">
      <span className="block truncate text-sm font-medium">{label}</span>
      <span className="flex items-center gap-1.5 truncate text-xs text-muted-foreground">
        <Robot className="size-3.5 shrink-0" />
        {status} · {counts}
      </span>
    </span>
  </div>
)

const Tile = ({ appID, name, action }: { appID: string; name: string; action: ReactNode }) => (
  <span className="flex h-11 items-center gap-2.5 rounded-xl bg-surface-soft px-3 text-[13px] font-medium">
    <Logo appID={appID} alt="" className="size-5.5" />
    <span className="flex-1 truncate">{name}</span>
    <span className="flex items-center gap-0.5 text-xs font-normal text-muted-foreground">{action}</span>
  </span>
)

export const ChannelsScreen = () => (
  <div className="space-y-2">
    <p className="text-sm font-semibold">In your inbox</p>
    <Account appID="instagram" label="@brightsidecleaning" status="Clerky answers first" counts="1 waiting on you" />
    <Account appID="gmail" label="hello@brightside.co" status="Clerky answers first" counts="2 with AI" />
    <p className="pt-1.5 text-sm font-semibold">Connect a channel</p>
    <div className="grid gap-1.5">
      <Tile appID="facebook-page" name="Messenger" action="Connect" />
      <Tile
        appID="whatsapp"
        name="WhatsApp"
        action={
          <>
            In Superclerk
            <ArrowUpRight weight="bold" className="size-3" />
          </>
        }
      />
    </div>
  </div>
)

export const JobScreen = () => (
  <div className="space-y-3">
    <div>
      <p className="text-sm font-semibold">Set up AI on @brightsidecleaning</p>
      <p className="mt-0.5 text-xs text-muted-foreground">
        It answers everyone who writes to this account from the moment you turn it on.
      </p>
    </div>
    <Value label="Its name" value="Clerky" />
    <Value
      label="Its job"
      tall
      value="Book cleanings, quote prices and answer questions about our services. Hand billing questions and complaints to the team."
    />
    <div className="flex justify-end">
      <Button>Turn on AI</Button>
    </div>
  </div>
)

const Said = ({ who, at, mine = false, children }: { who: string; at: string; mine?: boolean; children: string }) => (
  <div className={clsx("flex flex-col gap-1 py-1", mine ? "items-end" : "items-start")}>
    <p className="px-1 text-[11px] text-muted-foreground">
      <span className="font-medium">{who}</span> · {at}
    </p>
    <p
      className={clsx(
        "max-w-[85%] rounded-2xl px-3.5 py-2 text-[13.5px] leading-[1.45]",
        mine ? "rounded-tr-md bg-brand/10" : "rounded-tl-md bg-foreground/[0.055]",
      )}
    >
      {children}
    </p>
  </div>
)

const Answering = ({
  dot,
  title,
  detail,
  action,
}: {
  dot: string
  title: string
  detail: string
  action: ReactNode
}) => (
  <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 border-t border-border pt-2.5 text-[12px] text-muted-foreground">
    <span className={clsx("size-1.5 shrink-0 rounded-full", dot)} />
    <p className="min-w-40 flex-1">
      <span className="font-medium text-foreground/85">{title}</span> · {detail}
    </p>
    {action}
  </div>
)

export const ThreadScreen = () => (
  <div>
    <Said who="Dana Lee" at="2:14 PM">
      Can I move Saturday’s cleaning to 3pm?
    </Said>
    <Said who="Clerky" at="2:14 PM" mine>
      Done: Saturday at 3pm. See you then!
    </Said>
    <Answering
      dot="bg-emerald-500"
      title="Clerky answers"
      detail="Replying pauses it for 10 minutes"
      action={
        <Button variant="ghost" size="sm">
          Take over
        </Button>
      }
    />
  </div>
)

const Row = ({
  person,
  when,
  note,
  text,
  waiting,
}: {
  person: typeof DANA
  when: string
  note: string
  text: string
  waiting: boolean
}) => (
  <div className={clsx("flex items-center gap-2.5 rounded-[10px] px-2 py-2", waiting && "bg-foreground/[0.04]")}>
    <Avatar {...person} className="size-8" />
    <span className="min-w-0 flex-1">
      <span className="flex items-center gap-2">
        <span className={clsx("min-w-0 flex-1 truncate text-[13px]", waiting ? "font-semibold" : "font-medium")}>
          {person.name}
        </span>
        <span className="text-[11px] text-muted-foreground tabular-nums">{when}</span>
      </span>
      <span className="mt-0.5 flex items-center gap-2">
        <span
          className={clsx("min-w-0 flex-1 truncate text-xs", waiting ? "text-foreground/80" : "text-muted-foreground")}
        >
          <span className="font-medium text-foreground/75">{note} · </span>
          {text}
        </span>
        {waiting && <span className="size-2 shrink-0 rounded-full bg-brand" />}
      </span>
    </span>
  </div>
)

export const NeedsYouScreen = () => (
  <div className="space-y-2">
    <span className="flex h-8 items-center gap-2 rounded-[10px] bg-foreground/[0.04] px-2.5 text-[13px] text-muted-foreground">
      <MagnifyingGlass className="size-4" />
      Search conversations
    </span>
    <div className="flex gap-1">
      <span className={clsx(chipClass(true), "h-7 px-2.5")}>
        Needs you <span className="tabular-nums opacity-60">2</span>
      </span>
      <span className={clsx(chipClass(false), "h-7 px-2.5")}>
        Handled by AI <span className="tabular-nums opacity-60">14</span>
      </span>
      <span className={clsx(chipClass(false), "h-7 px-2.5")}>All</span>
    </div>
    <div>
      <Row person={PRIYA} when="1m" note="Handed off" text="A billing question: she was charged twice." waiting />
      <Row person={LENA} when="6m" note="Handed off" text="Damage report. She’s upset." waiting />
    </div>
  </div>
)

export const TakeOverScreen = () => (
  <div>
    <Said who="Lena Koch" at="3:02 PM">
      Your cleaner broke a vase today.
    </Said>
    <Said who="You" at="3:05 PM" mine>
      I’m so sorry, Lena. We’ll replace it. Can you send a photo?
    </Said>
    <Answering
      dot="bg-foreground/60"
      title="You have this chat"
      detail="Clerky stays out until you hand it back."
      action={
        <Button variant="secondary" size="sm">
          Hand back to Clerky
        </Button>
      }
    />
  </div>
)

export const CustomerScreen = () => (
  <div className="space-y-2.5">
    <div className="flex items-center gap-3">
      <Avatar {...DANA} className="size-9" />
      <span className="min-w-0">
        <span className="block text-sm font-semibold">Dana Lee</span>
        <span className="block text-xs text-muted-foreground">dana@example.com · +1 415 555 0199</span>
      </span>
    </div>
    <p className="flex flex-wrap gap-1">
      <Pill color="#059669">Customer</Pill>
      <Pill color="#2563eb">Every 2 weeks</Pill>
    </p>
    <div className={TILE}>
      <p className="text-[13px] font-semibold">Notes</p>
      <p className="mt-2 text-xs text-muted-foreground">
        <span className="font-medium">Your team</span> · Tue 10:40 AM
      </p>
      <p className="mt-1 text-[13.5px] leading-5">Side gate code 4412. Prefers afternoons.</p>
    </div>
  </div>
)

const People: [person: typeof DANA, stage: [string, string], reach: string, count: string][] = [
  [DANA, ["Customer", "#059669"], "dana@example.com", "3 conversations"],
  [MARCO, ["Lead", "#d97706"], "@marco.ruiz", "1 conversation"],
  [PRIYA, ["Customer", "#059669"], "priya@example.com", "2 conversations"],
  [LENA, ["Customer", "#059669"], "@lenakoch", "1 conversation"],
]

export const ContactsScreen = () => (
  <div className="space-y-2.5">
    <span className="flex h-9 items-center gap-2 rounded-full bg-foreground/[0.04] px-3 text-[13px] text-muted-foreground">
      <MagnifyingGlass className="size-4" />
      Search by name, email or phone
    </span>
    <div className="flex flex-wrap gap-1.5">
      <span className={chipClass(true)}>Every stage</span>
      <span className={chipClass(false)}>
        <span className="size-2 rounded-full bg-[#d97706]" />
        Lead
      </span>
      <span className={chipClass(false)}>
        <span className="size-2 rounded-full bg-[#059669]" />
        Customer
      </span>
      <span className={chipClass(false)}>Any tag</span>
    </div>
    <div className="grid gap-1.5">
      {People.map(([person, [stage, color], reach, count]) => (
        <div key={person.name} className={ROW}>
          <Avatar name={person.name} seed={person.seed} className="size-8" />
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-medium">{person.name}</span>
            <span className="block truncate text-xs text-muted-foreground">{reach}</span>
          </span>
          <Pill color={color}>{stage}</Pill>
          <span className="w-24 text-right text-xs text-muted-foreground max-sm:hidden">{count}</span>
        </div>
      ))}
    </div>
  </div>
)

const AtWork: [agent: string, logo: string, did: string, when: string][] = [
  ["Claude Code", "/logos/claudecode.svg", "Replied to Priya Shah on Gmail", "2m ago"],
  ["Codex", "/logos/codex.svg", "Added a note on Lena Koch", "18m ago"],
  ["Cursor", "/logos/cursor.svg", "Hid Marco Ruiz’s conversation until Monday", "1h ago"],
]

export const AgentsScreen = () => (
  <div className="space-y-1.5">
    {AtWork.map(([agent, logo, did, when]) => (
      <div key={agent} className={ROW}>
        <img src={logo} alt="" className="size-6 shrink-0 rounded bg-white p-0.5 object-contain" />
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-medium">{agent}</span>
          <span className="block truncate text-xs text-muted-foreground">{did}</span>
        </span>
        <span className="text-xs text-muted-foreground">{when}</span>
      </div>
    ))}
  </div>
)

const Files: [path: string, about: string][] = [
  ["src/inbox", "The inbox, the thread and the customer beside it"],
  ["src/contacts", "Everyone you talk to, and each one's page"],
  ["src/channels", "Connecting accounts and setting up AI"],
  ["src/api.ts", "Every call to Superclerk, through the SDK"],
  ["worker/index.ts", "The whole server: sign-in and passing calls on"],
]

export const FilesScreen = () => (
  <div className="space-y-1.5 font-mono text-xs">
    <p className="flex items-center gap-2 pb-1 font-sans text-sm font-medium">
      <Mark className="size-4 text-brand" />
      inboxclerk
    </p>
    {Files.map(([path, about]) => (
      <div key={path} className="flex flex-col gap-0.5 rounded-lg bg-muted/50 px-3 py-2 sm:flex-row sm:gap-3">
        <span className="shrink-0 sm:w-32">{path}</span>
        <span className="font-sans text-muted-foreground">{about}</span>
      </div>
    ))}
  </div>
)
