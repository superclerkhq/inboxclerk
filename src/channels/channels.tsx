import { ArrowUpRight, CircleNotch, Robot, Sparkle, WarningCircle } from "@phosphor-icons/react"
import type { InboxAccount, InboxAccountSettings, InboxSettings, InboxTemplate } from "@superclerk/sdk"
import { queryOptions, useMutation, useQuery } from "@tanstack/react-query"
import { useSearch } from "@tanstack/react-router"
import { clsx } from "clsx"
import { useRef, useState } from "react"

import { accountsQuery, all, superclerk } from "@/api"
import { FormDialog } from "@/components/form-dialog"
import { Button, Field, FIELD, Loading, Logo, Page, Problem, ROW, TextInput } from "@/components/ui"
import { accountKey, app, Apps, SUPERCLERK_INBOX } from "@/lib/inbox"

/** Where a connection holds several accounts, the one meant. */
const which = ({ providerAccountID }: InboxAccount) => ({ providerAccountID: providerAccountID ?? undefined })

const templatesQuery = queryOptions({
  queryKey: ["templates"],
  queryFn: () => all(superclerk.inbox.templates.list({ limit: 100 })),
  staleTime: Infinity,
  refetchInterval: false,
})

const TILE_LINK =
  "flex h-12 w-full cursor-pointer items-center gap-2.5 rounded-xl bg-surface-soft px-3 text-left text-[13px] font-medium transition-colors hover:bg-surface-strong disabled:cursor-not-allowed"

/** The accounts customers write to: the ones in the Inbox, the ones ready for AI, and every channel to connect. */
export function Channels() {
  const { connect_error } = useSearch({ from: "/" })
  const accounts = useQuery(accountsQuery)
  const listed = accounts.data?.filter((account) => account.listed !== null) ?? []
  // Connected, and of an app the Inbox answers, but not in the Inbox yet: AI going on is what puts it there.
  const ready = accounts.data?.filter((account) => account.listed === null && account.ai !== null) ?? []
  return (
    <Page
      title="Channels"
      description="Where your customers write to you. Set AI up on an account and it answers first; you take over whenever you like."
    >
      {connect_error && (
        <p role="alert" className="text-xs text-destructive">
          {connect_error}
        </p>
      )}
      {accounts.data ? (
        <>
          {listed.length > 0 && (
            <section aria-label="In your inbox" className="space-y-2">
              <h2 className="px-1 text-[15px] font-semibold tracking-[-0.01em]">In your inbox</h2>
              <ul className="grid gap-1.5">
                {listed.map((account) => (
                  <Listed key={accountKey(account)} account={account} />
                ))}
              </ul>
            </section>
          )}
          {ready.length > 0 && (
            <section aria-label="Ready for AI" className="space-y-2">
              <h2 className="px-1 text-[15px] font-semibold tracking-[-0.01em]">Ready for AI</h2>
              <p className="px-1 text-[13px] text-muted-foreground">
                Connected, but not in your inbox yet. Its messages arrive here once AI is set up on it.
              </p>
              <ul className="grid gap-1.5">
                {ready.map((account) => (
                  <Ready key={accountKey(account)} account={account} />
                ))}
              </ul>
            </section>
          )}
          <Connect first={listed.length + ready.length === 0} />
        </>
      ) : (
        <Loading query={accounts} />
      )}
    </Page>
  )
}

const AccountName = ({ account }: { account: InboxAccount }) => (
  <div className="flex min-w-0 flex-1 items-center gap-3">
    <Logo appID={account.appID} alt="" className="size-8 rounded-lg p-1" />
    <span className="min-w-0">
      <span dir="auto" className="block truncate text-sm font-medium">
        {account.label}
      </span>
      <span className="block truncate text-xs text-muted-foreground">{app(account.appID).name}</span>
    </span>
  </div>
)

/** Who answers an account, in a few words, and whether that wants a look. */
function answeredBy({ ai }: InboxAccount) {
  const by = ai?.answeredBy
  if (ai?.blocked) return { text: ai.blocked, warn: true }
  if (!by) return { text: "Your team answers", warn: false }
  if (by.workflow?.paused || by.turnedOff) return { text: "AI is off, so your team answers", warn: true }
  if (by.audience === "testers") return { text: `${by.agent.name} answers testers only`, warn: false }
  return { text: `${by.agent.name} answers first`, warn: false }
}

function Listed({ account }: { account: InboxAccount }) {
  const [dialog, setDialog] = useState<"settings" | "setup" | "remove">()
  const settings = useQuery({
    queryKey: ["settings", accountKey(account)],
    queryFn: () => superclerk.inbox.accounts.settings.get(account.connectionID, which(account)),
    enabled: dialog === "settings",
    refetchInterval: false,
  })
  const templates = useQuery(templatesQuery).data
  const remove = useMutation({
    mutationFn: () => superclerk.inbox.accounts.remove(account.connectionID, which(account)),
  })
  const status = answeredBy(account)
  const { needsYou, handledByAI, repliesWaiting, removeRefusal } = account.listed!
  const close = () => setDialog(undefined)
  return (
    <li className={clsx(ROW, "sm:flex-nowrap sm:gap-6")}>
      <AccountName account={account} />
      <div className="flex min-w-0 flex-col gap-0.5 text-xs sm:w-64">
        <span
          className={clsx(
            "flex items-center gap-1.5",
            status.warn ? "text-amber-700 dark:text-amber-300" : "text-foreground/85",
          )}
        >
          {status.warn ? <WarningCircle weight="fill" className="size-3.5" /> : <Robot className="size-3.5" />}
          <span className="truncate" title={status.text}>
            {status.text}
          </span>
        </span>
        <span className="text-muted-foreground">
          {needsYou} waiting on you · {handledByAI} with AI
          {repliesWaiting > 0 && ` · ${repliesWaiting} replies wait for a reconnect`}
        </span>
      </div>
      <div className="flex shrink-0 gap-1.5 sm:w-44 sm:justify-end">
        {account.ai?.answeredBy?.workflow?.managedBy === "inbox" && (
          <Button
            variant="secondary"
            size="sm"
            pending={dialog === "settings" && settings.isPending}
            onClick={() => setDialog("settings")}
          >
            AI settings
          </Button>
        )}
        {account.ai && !account.ai.answeredBy && (
          <Button size="sm" disabled={!templates} onClick={() => setDialog("setup")}>
            <Sparkle weight="fill" className="size-3" />
            Set up AI
          </Button>
        )}
        {removeRefusal === null && (
          <Button variant="ghost" size="sm" onClick={() => setDialog("remove")}>
            Remove
          </Button>
        )}
      </div>
      {dialog === "settings" && <Problem error={settings.error} />}
      {dialog === "settings" && settings.data && (
        <Settings key={settings.data.revision} account={account} loaded={settings.data} onClose={close} />
      )}
      {dialog === "setup" && <SetUp account={account} templates={templates!} onClose={close} />}
      {dialog === "remove" && (
        <FormDialog
          title={`Remove ${account.label} from your inbox?`}
          description="Its AI stops answering and new messages stop arriving here. The conversations you have stay. You can set it up again later."
          action="Remove"
          variant="danger"
          mutation={remove}
          onSubmit={() => remove.mutate(undefined, { onSuccess: close })}
          onClose={close}
        />
      )}
    </li>
  )
}

function Ready({ account }: { account: InboxAccount }) {
  const [settingUp, setSettingUp] = useState(false)
  const templates = useQuery(templatesQuery).data
  const { blocked } = account.ai!
  return (
    <li className={clsx(ROW, "sm:flex-nowrap sm:gap-6")}>
      <AccountName account={account} />
      {blocked && <p className="text-xs text-amber-700 sm:w-64 dark:text-amber-300">{blocked}</p>}
      <Button size="sm" disabled={blocked !== null || !templates} onClick={() => setSettingUp(true)}>
        <Sparkle weight="fill" className="size-3" />
        Set up AI
      </Button>
      {settingUp && <SetUp account={account} templates={templates!} onClose={() => setSettingUp(false)} />}
    </li>
  )
}

/** AI on an account, from one of its app's templates as it comes. Its settings change afterwards, in AI settings. */
function SetUp({
  account,
  templates,
  onClose,
}: {
  account: InboxAccount
  templates: InboxTemplate[]
  onClose: () => void
}) {
  // An account AI can be set up on has a template of its app.
  const choices = templates.filter((template) => template.appID === account.appID)
  const [chosen, setChosen] = useState(choices[0]!.id)
  const template = choices.find((item) => item.id === chosen)!
  const current = account.ai!.answeredBy
  // The same choices keep one key until they succeed, so a retry after a lost answer continues that setup; other
  // choices are another setup. The API takes only a UUIDv4.
  const keys = useRef(new Map<string, string>())
  const setUp = useMutation({
    mutationFn: (settings: InboxSettings) => {
      const choice = JSON.stringify([template.id, template.version, settings])
      const key = keys.current.get(choice) ?? crypto.randomUUID()
      keys.current.set(choice, key)
      return superclerk.inbox.accounts.ai.create(
        account.connectionID,
        { ...which(account), templateID: template.id, version: template.version, replace: current !== null, settings },
        { idempotencyKey: key },
      )
    },
  })
  const { agent, sendingHours } = template.settings
  return (
    <FormDialog
      title={`Set up AI on ${account.label}`}
      description="It answers everyone who writes to this account from the moment you turn it on."
      action="Turn on AI"
      mutation={setUp}
      onSubmit={(values) =>
        setUp.mutate(
          {
            ...template.settings,
            agent: agent.kind === "own" ? { ...agent, name: values.name! } : agent,
            // A phone line's AI texts customers first only within hours its owner chose, on their clock.
            ...(sendingHours && {
              sendingHours: { ...sendingHours, timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone },
            }),
          },
          { onSuccess: onClose },
        )
      }
      onClose={onClose}
    >
      {choices.length > 1 && (
        <div role="radiogroup" aria-label="Its job" className="grid gap-1.5">
          {choices.map((item) => (
            <label
              key={item.id}
              className="cursor-pointer rounded-lg bg-surface-soft px-3.5 py-2.5 hover:bg-surface-strong has-checked:bg-foreground/[0.08]"
            >
              <input
                type="radio"
                checked={item.id === template.id}
                onChange={() => setChosen(item.id)}
                className="sr-only"
              />
              <span className="block text-[13px] font-medium">{item.name}</span>
              <span className="block text-xs text-muted-foreground">{item.summary}</span>
            </label>
          ))}
        </div>
      )}
      {agent.kind === "own" && (
        <Field label="Its name" hint="Customers meet it by this name.">
          <TextInput key={template.id} name="name" required maxLength={60} defaultValue={agent.name} dir="auto" />
        </Field>
      )}
      <div className="rounded-lg bg-surface-soft px-3.5 py-3">
        <p className="text-[13px] font-medium">{template.name}</p>
        <p className="mt-1 text-xs leading-5 text-muted-foreground">{template.summary}</p>
        <p className="mt-3 text-xs font-medium text-muted-foreground">Its job</p>
        <p className="mt-0.5 text-[13px] leading-5 whitespace-pre-wrap">{template.settings.goal}</p>
      </div>
      {template.setupAdvice && (
        <p className="rounded-lg bg-amber-500/10 px-3.5 py-3 text-[13px] leading-5">{template.setupAdvice}</p>
      )}
      {current && (
        <p className="text-[13px] leading-5 text-muted-foreground">
          {current.agent.name} answers this account now. Its conversations move to the new AI.
        </p>
      )}
    </FormDialog>
  )
}

/** What the account's AI is told: who it is, where it's its own, and its job. Saving puts it live at once. */
function Settings({
  account,
  loaded,
  onClose,
}: {
  account: InboxAccount
  loaded: InboxAccountSettings
  onClose: () => void
}) {
  // AI set up here changes here, so its settings are there to read.
  const settings = loaded.settings!
  const own = settings.agent.kind === "own" ? settings.agent : undefined
  const save = useMutation({
    mutationFn: (next: InboxSettings) =>
      superclerk.inbox.accounts.settings.update(account.connectionID, {
        ...which(account),
        expectedRevision: loaded.revision,
        settings: next,
      }),
    // Here, not in mutate(): the save's own refetch brings a new revision, which can remount this form first, and
    // mutate()'s callbacks never run for a form that's gone.
    onSuccess: onClose,
  })
  return (
    <FormDialog
      title="AI settings"
      description={`What ${account.label}'s AI is told. Saving puts it live at once: the next conversation runs on it.`}
      action="Save"
      mutation={save}
      onSubmit={(values) =>
        save.mutate({
          ...settings,
          goal: values.goal!,
          agent: own ? { ...own, name: values.name!, instructions: values.instructions! } : settings.agent,
        })
      }
      onClose={onClose}
    >
      {own ? (
        <>
          <Field label="Its name">
            <TextInput name="name" required maxLength={60} defaultValue={own.name} dir="auto" />
          </Field>
          <Field label="Who it is">
            <textarea
              name="instructions"
              rows={5}
              dir="auto"
              defaultValue={own.instructions}
              className={clsx(FIELD, "resize-y")}
            />
          </Field>
        </>
      ) : (
        <p className="text-[13px] text-muted-foreground">
          A workspace agent answers here; it changes in Superclerk's Agents.
        </p>
      )}
      <Field label="Its job">
        <textarea
          name="goal"
          rows={6}
          required
          dir="auto"
          defaultValue={settings.goal}
          className={clsx(FIELD, "resize-y")}
        />
      </Field>
    </FormDialog>
  )
}

/** Every channel the Inbox answers: three connect here with their own sign-in, the rest set up in Superclerk. */
function Connect({ first }: { first: boolean }) {
  const connect = useMutation({
    mutationFn: (appID: string) =>
      superclerk.connect.links.create({ appID, headless: true, returnURL: `${location.origin}/?page=channels` }),
    onSuccess: (link) => location.assign(link.url),
  })
  return (
    <section aria-label="Connect a channel" className="space-y-2">
      <h2 className="px-1 text-[15px] font-semibold tracking-[-0.01em]">
        {first ? "Connect where your customers write" : "Connect another channel"}
      </h2>
      <ul className="grid gap-1.5 sm:grid-cols-2 lg:grid-cols-3">
        {Apps.map((item) => (
          <li key={item.id}>
            {item.connects ? (
              <button
                type="button"
                disabled={connect.isPending}
                onClick={() => connect.mutate(item.id)}
                className={TILE_LINK}
              >
                <Logo appID={item.id} alt="" className="size-6" />
                <span className="flex-1">{item.name}</span>
                {connect.isPending && connect.variables === item.id ? (
                  <CircleNotch className="size-3.5 animate-spin text-muted-foreground" />
                ) : (
                  <span className="text-xs font-normal text-muted-foreground">Connect</span>
                )}
              </button>
            ) : (
              <a href={SUPERCLERK_INBOX} target="_blank" rel="noreferrer" className={TILE_LINK}>
                <Logo appID={item.id} alt="" className="size-6" />
                <span className="flex-1">{item.name}</span>
                <span className="flex items-center gap-0.5 text-xs font-normal text-muted-foreground">
                  In Superclerk
                  <ArrowUpRight weight="bold" className="size-3" />
                </span>
              </a>
            )}
          </li>
        ))}
      </ul>
      <Problem error={connect.error} />
      <p className="px-1 text-xs leading-5 text-muted-foreground">
        WhatsApp, Telegram, website chat and text messages each have a setup of their own in Superclerk. They show up
        here once added.
      </p>
    </section>
  )
}
