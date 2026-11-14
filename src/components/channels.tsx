import { useRef, useState, type FormEvent } from "react"
import { useQuery } from "@tanstack/react-query"
import { ArrowUpRight, CircleNotch, Robot, Sparkle, WarningCircle } from "@phosphor-icons/react"

import { Button } from "@/components/common/button"
import { ErrorState, LoadingState } from "@/components/common/empty-state"
import { Field, fieldTone, TextInput } from "@/components/common/form"
import { ConfirmDialog, FormDialog, FormError } from "@/components/common/form-dialog"
import { PageBody, PageHeader } from "@/components/common/page"
import { SelectMenu } from "@/components/common/select-menu"
import { errorMessage } from "@/lib/errors"
import { t } from "@/lib/i18n"
import {
  accountKey,
  accountsQuery,
  appLogo,
  appTitle,
  CONNECTABLE_APPS,
  SUPERCLERK_INBOX,
  useAccountSettings,
  useConnect,
  useRemoveFromInbox,
  useSaveSettings,
  useSetUpAI,
  useTemplates,
  type InboxAccount,
  type InboxSettings,
} from "@/lib/inbox"
import { cn } from "@/lib/utils"

const TILE = "rounded-xl bg-surface-soft p-4"

/** The accounts customers write to: the ones in the Inbox, the ones ready for AI, and a way to connect another. */
export function ChannelsView({ connectError }: { connectError?: string }) {
  const accounts = useQuery(accountsQuery)
  const listed = accounts.data?.filter((account) => account.listed !== null) ?? []
  // Connected, and of an app the Inbox answers, but not in the Inbox yet: AI going on is what puts it there.
  const ready = accounts.data?.filter((account) => account.listed === null && account.ai !== null) ?? []
  return (
    <>
      <PageHeader
        title={t("Channels")}
        description={t(
          "Where your customers write to you. Set AI up on an account and it answers first; you take over whenever you like.",
        )}
      />
      <PageBody>
        <div className="flex max-w-4xl flex-col gap-10">
          {connectError ? <FormError>{connectError}</FormError> : null}
          {accounts.data ? (
            <>
              {listed.length > 0 ? (
                <section aria-label={t("In your inbox")} className="flex flex-col gap-1.5">
                  <h2 className="px-1 pb-1 text-[15px] font-semibold tracking-[-0.01em]">{t("In your inbox")}</h2>
                  {listed.map((account) => (
                    <ListedAccount key={accountKey(account)} account={account} />
                  ))}
                </section>
              ) : null}
              {ready.length > 0 ? (
                <section aria-label={t("Ready for AI")} className="flex flex-col gap-1.5">
                  <h2 className="px-1 text-[15px] font-semibold tracking-[-0.01em]">{t("Ready for AI")}</h2>
                  <p className="px-1 pb-1 text-[13px] text-muted-foreground">
                    {t("Connected, but not in your inbox yet. Its messages arrive here once AI is set up on it.")}
                  </p>
                  {ready.map((account) => (
                    <ReadyAccount key={accountKey(account)} account={account} />
                  ))}
                </section>
              ) : null}
              <ConnectChannel first={listed.length === 0 && ready.length === 0} />
            </>
          ) : accounts.error ? (
            <ErrorState
              message={errorMessage(accounts.error, t("Could not load your channels"))}
              onRetry={() => void accounts.refetch()}
            />
          ) : (
            <LoadingState message={t("Loading channels…")} />
          )}
        </div>
      </PageBody>
    </>
  )
}

function AccountName({ account }: { account: InboxAccount }) {
  const logo = appLogo(account.appID)
  return (
    <div className="flex min-w-0 flex-1 items-center gap-3">
      {logo ? (
        <img src={logo} alt="" className="size-8 shrink-0 rounded-lg bg-white object-contain p-1" />
      ) : (
        <span className="size-8 shrink-0 rounded-lg bg-muted" />
      )}
      <span className="min-w-0">
        <span className="bidi-auto block truncate text-[14px] font-medium text-foreground">{account.label}</span>
        <span className="block truncate text-[12.5px] text-muted-foreground">{appTitle(account.appID)}</span>
      </span>
    </div>
  )
}

/** Who answers an account, in a few words. */
function answering(account: InboxAccount) {
  const answeredBy = account.ai?.answeredBy
  if (account.ai?.blocked) return { text: account.ai.blocked, warn: true }
  if (!answeredBy) return { text: t("Your team answers"), warn: false }
  if (answeredBy.workflow?.paused || answeredBy.turnedOff)
    return { text: t("AI is off, so your team answers"), warn: true }
  if (answeredBy.audience === "testers")
    return { text: t("{agent} answers testers only", { agent: answeredBy.agent.name }), warn: false }
  return { text: t("{agent} answers first", { agent: answeredBy.agent.name }), warn: false }
}

function ListedAccount({ account }: { account: InboxAccount }) {
  const [editing, setEditing] = useState(false)
  const [removing, setRemoving] = useState(false)
  const [settingUp, setSettingUp] = useState(false)
  const remove = useRemoveFromInbox()
  const status = answering(account)
  const answeredBy = account.ai?.answeredBy
  const listed = account.listed!
  return (
    <div className={cn(TILE, "flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-6")}>
      <AccountName account={account} />
      <div className="flex min-w-0 flex-col gap-0.5 text-[12.5px] sm:w-64">
        <span
          className={cn(
            "flex items-center gap-1.5",
            status.warn ? "text-amber-700 dark:text-amber-300" : "text-foreground/85",
          )}
        >
          {status.warn ? <WarningCircle size={13} weight="fill" aria-hidden /> : <Robot size={13} aria-hidden />}
          <span className="min-w-0 truncate" title={status.text}>
            {status.text}
          </span>
        </span>
        <span className="text-muted-foreground">
          {t("{needs} need you · {ai} with AI", { needs: listed.needsYou, ai: listed.handledByAI })}
          {listed.repliesWaiting > 0
            ? ` · ${t("{count} replies wait for a reconnect", { count: listed.repliesWaiting })}`
            : ""}
        </span>
      </div>
      <div className="flex shrink-0 items-center gap-1.5">
        {answeredBy?.workflow?.managedBy === "inbox" ? (
          <Button type="button" variant="secondary" size="sm" onClick={() => setEditing(true)}>
            {t("AI settings")}
          </Button>
        ) : account.ai !== null && answeredBy === null ? (
          <Button type="button" size="sm" onClick={() => setSettingUp(true)}>
            <Sparkle size={12} weight="fill" aria-hidden />
            {t("Set up AI")}
          </Button>
        ) : null}
        {listed.removeRefusal === null ? (
          <Button type="button" variant="ghost" size="sm" onClick={() => setRemoving(true)}>
            {t("Remove")}
          </Button>
        ) : null}
      </div>
      {editing ? <SettingsDialog account={account} onOpenChange={setEditing} /> : null}
      {settingUp ? <SetUpDialog account={account} onOpenChange={setSettingUp} /> : null}
      <ConfirmDialog
        open={removing}
        title={t("Remove {account} from your inbox?", { account: account.label })}
        description={t(
          "Its AI stops answering and new messages stop arriving here. The conversations you have stay. You can set it up again later.",
        )}
        confirmLabel={t("Remove")}
        pending={remove.isPending}
        onConfirm={() => remove.mutate(account, { onSuccess: () => setRemoving(false) })}
        onOpenChange={setRemoving}
      >
        {remove.error ? <FormError>{errorMessage(remove.error, t("Couldn't remove it"))}</FormError> : null}
      </ConfirmDialog>
    </div>
  )
}

function ReadyAccount({ account }: { account: InboxAccount }) {
  const [settingUp, setSettingUp] = useState(false)
  return (
    <div className={cn(TILE, "flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-6")}>
      <AccountName account={account} />
      {account.ai?.blocked ? (
        <p className="text-[12.5px] text-amber-700 sm:w-64 dark:text-amber-300">{account.ai.blocked}</p>
      ) : null}
      <Button
        type="button"
        size="sm"
        className="self-start sm:self-auto"
        disabled={account.ai?.blocked !== null}
        onClick={() => setSettingUp(true)}
      >
        <Sparkle size={12} weight="fill" aria-hidden />
        {t("Set up AI")}
      </Button>
      {settingUp ? <SetUpDialog account={account} onOpenChange={setSettingUp} /> : null}
    </div>
  )
}

/** AI on an account, from one of its app's templates as it comes. Its settings change afterwards, in AI settings. */
function SetUpDialog({ account, onOpenChange }: { account: InboxAccount; onOpenChange: (open: boolean) => void }) {
  const templates = (useTemplates().data ?? []).filter((template) => template.appID === account.appID)
  const setUp = useSetUpAI()
  const [chosen, setChosen] = useState<string>()
  const template = templates.find((entry) => entry.id === chosen) ?? templates[0]
  // The template offers a name nobody in the workspace goes by; the owner may give it another.
  const [named, setNamed] = useState<string>()
  const offered = template?.settings.agent.kind === "own" ? template.settings.agent.name : undefined
  const name = named ?? offered
  // The same choices keep one key until they succeed, so a retry after a lost answer continues that setup; other
  // choices are another setup. The API takes only a UUIDv4.
  const keys = useRef(new Map<string, string>())
  const replacing = account.ai?.answeredBy !== null && account.ai?.answeredBy !== undefined

  function submit(event: FormEvent) {
    event.preventDefault()
    if (!template) return
    const { agent, sendingHours } = template.settings
    const settings = {
      ...template.settings,
      agent: agent.kind === "own" ? { ...agent, name: name!.trim() } : agent,
      // A phone line's AI texts customers first only within hours its owner chose, on their clock.
      ...(sendingHours && {
        sendingHours: { ...sendingHours, timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone },
      }),
    }
    const choice = JSON.stringify([template.id, template.version, settings])
    const idempotencyKey = keys.current.get(choice) ?? crypto.randomUUID()
    keys.current.set(choice, idempotencyKey)
    setUp.mutate(
      { account, templateID: template.id, version: template.version, replace: replacing, settings, idempotencyKey },
      { onSuccess: () => onOpenChange(false) },
    )
  }

  return (
    <FormDialog
      subject={{ name: account.label, logo: appLogo(account.appID) }}
      title={t("Set up AI")}
      description={t("It answers everyone who writes to this account from the moment you turn it on.")}
      pending={setUp.isPending}
      submitLabel={t("Turn on AI")}
      submitDisabled={!template || (offered !== undefined && !name?.trim())}
      onSubmit={submit}
      onOpenChange={onOpenChange}
    >
      {template ? (
        <>
          {offered !== undefined ? (
            <Field label={t("Its name")}>
              <TextInput
                dir="auto"
                aria-label={t("Its name")}
                value={name}
                maxLength={60}
                required
                onChange={(event) => setNamed(event.target.value)}
              />
            </Field>
          ) : null}
          {templates.length > 1 ? (
            <Field label={t("Its job")}>
              <SelectMenu
                aria-label={t("Its job")}
                tone="soft"
                value={template.id}
                items={templates.map((entry) => ({ value: entry.id, label: entry.name, hint: entry.summary }))}
                onChange={setChosen}
              />
            </Field>
          ) : null}
          <div className="rounded-lg bg-surface-soft px-3.5 py-3">
            <p className="text-[13.5px] font-medium text-foreground">{template.name}</p>
            <p className="mt-1 text-[13px] leading-5 text-muted-foreground">{template.summary}</p>
            <p className="mt-3 text-[12px] font-medium text-muted-foreground">{t("Its job")}</p>
            <p className="mt-0.5 whitespace-pre-wrap text-[13px] leading-5 text-foreground/85">
              {template.settings.goal}
            </p>
          </div>
          {template.setupAdvice ? (
            <p className="rounded-lg bg-amber-500/10 px-3.5 py-3 text-[13px] leading-5 text-foreground">
              {template.setupAdvice}
            </p>
          ) : null}
          {replacing ? (
            <p className="text-[13px] leading-5 text-muted-foreground">
              {t("{agent} answers this account now. Its conversations move to the new AI.", {
                agent: account.ai!.answeredBy!.agent.name,
              })}
            </p>
          ) : null}
        </>
      ) : (
        <p className="flex items-center gap-2 text-[13px] text-muted-foreground">
          <CircleNotch size={14} className="animate-spin" />
          {t("Loading what it can do…")}
        </p>
      )}
      {setUp.error ? (
        <FormError>{errorMessage(setUp.error, t("Couldn't turn AI on for this account."))}</FormError>
      ) : null}
    </FormDialog>
  )
}

/** What the account's AI is told: who it is, if it's its own, and its job. Saving puts it live at once. */
function SettingsDialog({ account, onOpenChange }: { account: InboxAccount; onOpenChange: (open: boolean) => void }) {
  const query = useAccountSettings(account, true)
  const loaded = query.data
  return loaded?.settings ? (
    <SettingsForm
      key={loaded.revision}
      account={account}
      revision={loaded.revision}
      settings={loaded.settings}
      onOpenChange={onOpenChange}
    />
  ) : (
    <FormDialog
      subject={{ name: account.label, logo: appLogo(account.appID) }}
      title={t("AI settings")}
      pending={false}
      footer={<></>}
      onSubmit={(event) => event.preventDefault()}
      onOpenChange={onOpenChange}
    >
      {query.error ? (
        <FormError>{errorMessage(query.error, t("Couldn't load its settings"))}</FormError>
      ) : loaded?.locked === "builder" ? (
        <p className="text-[13px] leading-5 text-muted-foreground">
          {t("This account's AI was built in Superclerk's Automations, so it changes there.")}
        </p>
      ) : (
        <LoadingState message={t("Loading settings…")} />
      )}
    </FormDialog>
  )
}

function SettingsForm({
  account,
  revision,
  settings,
  onOpenChange,
}: {
  account: InboxAccount
  revision: number
  settings: InboxSettings
  onOpenChange: (open: boolean) => void
}) {
  const save = useSaveSettings(account)
  const own = settings.agent.kind === "own" ? settings.agent : undefined
  const [goal, setGoal] = useState(settings.goal)
  const [name, setName] = useState(own?.name ?? "")
  const [instructions, setInstructions] = useState(own?.instructions ?? "")
  const dirty =
    goal !== settings.goal || (own !== undefined && (name !== own.name || instructions !== own.instructions))

  function submit(event: FormEvent) {
    event.preventDefault()
    save.mutate(
      {
        expectedRevision: revision,
        settings: {
          ...settings,
          goal: goal.trim(),
          agent: own ? { ...own, name: name.trim(), instructions: instructions.trim() } : settings.agent,
        },
      },
      { onSuccess: () => onOpenChange(false) },
    )
  }

  return (
    <FormDialog
      subject={{ name: account.label, logo: appLogo(account.appID) }}
      title={t("AI settings")}
      description={t("Saving puts these live at once: the next conversation runs on them.")}
      pending={save.isPending}
      dirty={dirty}
      submitDisabled={!dirty || !goal.trim() || (own !== undefined && !name.trim())}
      onSubmit={submit}
      onOpenChange={onOpenChange}
    >
      {own ? (
        <Field label={t("Its name")}>
          <TextInput
            dir="auto"
            aria-label={t("Its name")}
            value={name}
            maxLength={60}
            required
            onChange={(event) => setName(event.target.value)}
          />
        </Field>
      ) : null}
      {own ? (
        <Field label={t("Who it is")}>
          <textarea
            dir="auto"
            rows={5}
            value={instructions}
            onChange={(event) => setInstructions(event.target.value)}
            className={cn(fieldTone("outline"), "resize-y py-2 text-[13px] leading-5")}
          />
        </Field>
      ) : (
        <p className="text-[13px] text-muted-foreground">
          {t("A workspace agent answers here; it changes in Superclerk's Agents.")}
        </p>
      )}
      <Field label={t("Its job")}>
        <textarea
          dir="auto"
          rows={6}
          required
          value={goal}
          onChange={(event) => setGoal(event.target.value)}
          className={cn(fieldTone("outline"), "resize-y py-2 text-[13px] leading-5")}
        />
      </Field>
      {save.error ? <FormError>{errorMessage(save.error, t("Couldn't save its settings"))}</FormError> : null}
    </FormDialog>
  )
}

/** Every app that connects here with its own sign-in, one click away; the rest set up in Superclerk. */
function ConnectChannel({ first }: { first: boolean }) {
  const connect = useConnect()
  const starting =
    connect.isPending && connect.variables !== undefined && "appID" in connect.variables
      ? connect.variables.appID
      : null
  return (
    <section aria-label={t("Connect a channel")} className="flex flex-col gap-2">
      <h2 className="px-1 text-[15px] font-semibold tracking-[-0.01em]">
        {first ? t("Connect where your customers write") : t("Connect another channel")}
      </h2>
      <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-3">
        {CONNECTABLE_APPS.map((appID) => (
          <button
            key={appID}
            type="button"
            disabled={connect.isPending}
            onClick={() => connect.mutate({ appID })}
            className="flex min-w-0 cursor-pointer items-center gap-2.5 rounded-xl bg-surface-soft px-3 py-2.5 text-left transition-colors hover:bg-surface-medium focus-visible:outline-2 focus-visible:outline-ring disabled:cursor-not-allowed"
          >
            <img src={appLogo(appID)} alt="" className="size-6 shrink-0 object-contain" />
            <span className="min-w-0 flex-1 text-[13px] font-medium text-foreground">{appTitle(appID)}</span>
            {starting === appID ? (
              <CircleNotch size={14} className="shrink-0 animate-spin text-muted-foreground" />
            ) : null}
          </button>
        ))}
      </div>
      {connect.error ? <FormError>{errorMessage(connect.error, t("Could not start connecting"))}</FormError> : null}
      <p className="px-1 pt-1 text-[12.5px] leading-5 text-muted-foreground">
        {t("WhatsApp, Telegram, your website chat and phone lines each have a setup of their own.")}{" "}
        <a
          href={SUPERCLERK_INBOX}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-0.5 font-medium text-foreground underline underline-offset-2"
        >
          {t("Add them in Superclerk")}
          <ArrowUpRight size={11} weight="bold" aria-hidden />
        </a>{" "}
        {t("and they show up here.")}
      </p>
    </section>
  )
}
