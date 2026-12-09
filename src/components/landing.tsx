import { ArrowRight, ChatCircleDots, Eye, GithubLogo, HandPalm } from "@phosphor-icons/react"
import type { ReactNode } from "react"

import {
  AgentsScreen,
  ChannelsScreen,
  ContactsScreen,
  CustomerScreen,
  FilesScreen,
  JobScreen,
  NeedsYouScreen,
  Screen,
  TakeOverScreen,
  ThreadScreen,
} from "@/components/landing-screens"
import { AppList, Button, buttonClass, Wordmark } from "@/components/ui"

const GITHUB = "https://github.com/superclerkhq/inboxclerk"
const DEPLOY = `https://deploy.workers.cloudflare.com/?url=${GITHUB}`
const DOCS = "https://docs.superclerk.com/conversations"
const MCP = "https://api.superclerk.com/v1/mcp"

const Point = ({ icon, title, children }: { icon: ReactNode; title: string; children: ReactNode }) => (
  <div className="rounded-2xl bg-surface-soft px-5 py-4">
    <p className="flex items-center gap-2 text-sm font-medium">
      <span className="text-brand">{icon}</span>
      {title}
    </p>
    <p className="mt-1.5 text-[13px] leading-5 text-muted-foreground">{children}</p>
  </div>
)

function Section({ id, title, lead, children }: { id: string; title: string; lead: ReactNode; children: ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="scroll-mt-8">
      <h2 id={`${id}-title`} className="text-[26px] leading-tight font-semibold tracking-tight sm:text-[32px]">
        {title}
      </h2>
      <p className="mt-3 max-w-2xl text-[15px] leading-7 text-muted-foreground">{lead}</p>
      <div className="mt-8">{children}</div>
    </section>
  )
}

/** A titled tile of plain text: a case, an answer, a way to build. */
const Tile = ({ title, children }: { title: string; children: ReactNode }) => (
  <li className="rounded-2xl bg-surface-soft p-5">
    <h3 className="text-[15px] font-semibold tracking-tight">{title}</h3>
    <div className="mt-1.5 text-[13.5px] leading-6 text-muted-foreground">{children}</div>
  </li>
)

/** One step of how it works, over the piece of the app that does it. */
const Step = ({
  number,
  title,
  children,
  screen,
}: {
  number: number
  title: string
  children: ReactNode
  screen: ReactNode
}) => (
  <li className="flex flex-col overflow-hidden rounded-2xl bg-surface-soft px-5 pt-5">
    <p className="text-[13px] font-medium text-brand tabular-nums">{number}</p>
    <h3 className="mt-0.5 text-[17px] font-semibold tracking-tight">{title}</h3>
    <p className="mt-1.5 text-[13.5px] leading-6 text-muted-foreground">{children}</p>
    <div className="mt-auto pt-6">
      <Screen>{screen}</Screen>
    </div>
  </li>
)

/** A moment in one afternoon: when, what happened, and how it ended. On a phone the words go under. */
const Moment = ({ when, outcome, children }: { when: string; outcome: string; children: ReactNode }) => (
  <li className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-1 rounded-xl bg-surface-soft px-4 py-3 text-[13.5px] leading-6 sm:grid-cols-[8rem_1fr_9rem]">
    <span className="text-muted-foreground">{when}</span>
    <span className="order-last col-span-2 sm:order-none sm:col-span-1">{children}</span>
    <span className="text-right font-medium">{outcome}</span>
  </li>
)

const UseCase = ({ title, job, children }: { title: string; job: string; children: ReactNode }) => (
  <li className="flex flex-col rounded-2xl bg-surface-soft p-5">
    <h3 className="text-[16px] font-semibold tracking-tight">{title}</h3>
    <p className="mt-1.5 text-[13.5px] leading-6 text-muted-foreground">{children}</p>
    <p className="mt-auto pt-4">
      <span className="block rounded-xl bg-background px-3.5 py-2.5 text-[12.5px] leading-5">{job}</span>
    </p>
  </li>
)

const Bullets = ({ items }: { items: ReactNode[] }) => (
  <ul className="space-y-2.5 text-[14px] leading-6">
    {items.map((item, index) => (
      <li key={index} className="flex gap-3">
        <span aria-hidden className="mt-[9px] size-1.5 shrink-0 rounded-full bg-brand" />
        <span>{item}</span>
      </li>
    ))}
  </ul>
)

const Code = ({ children }: { children: string }) => (
  <code className="rounded bg-foreground/[0.06] px-1 py-0.5 font-mono text-[12.5px] whitespace-nowrap">{children}</code>
)

const SignIn = () => (
  <form method="post" action="/oauth/signin">
    <Button type="submit" size="lg">
      Sign in with Superclerk
      <ArrowRight weight="bold" className="size-4" />
    </Button>
  </form>
)

const Nav = [
  { href: "#how", label: "How it works" },
  { href: "#use-cases", label: "Use cases" },
  { href: "#agents", label: "AI agents" },
  { href: "#open-source", label: "Open source" },
  { href: "#deploy", label: "Deploy" },
]

const DeploySteps = [
  <>Click Deploy to Cloudflare and sign in to Cloudflare.</>,
  <>Connect GitHub or GitLab. Cloudflare copies this repository into your account.</>,
  <>
    Paste any long random string as <Code>SESSION_SECRET</Code>; <Code>openssl rand -base64 32</Code> makes one. Leave{" "}
    <Code>SUPERCLERK_URL</Code> as it is.
  </>,
  <>Deploy, open your Worker's address, and sign in with Superclerk.</>,
]

/** What a visitor sees before signing in: what the app does, how, for whom, and how to run a copy of their own. */
export function Landing({ problem }: { problem?: string }) {
  return (
    <div className="app-viewport overflow-y-auto">
      <main className="mx-auto flex max-w-5xl flex-col gap-24 px-5 pt-10 pb-16 sm:gap-28 sm:pt-14">
        <div className="flex flex-col gap-14 sm:gap-20">
          <nav className="flex items-center justify-between gap-4">
            <Wordmark />
            <div className="flex items-center gap-1 text-[13px] text-muted-foreground">
              {Nav.map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  className="hidden rounded-md px-2.5 py-1.5 hover:text-foreground md:block"
                >
                  {item.label}
                </a>
              ))}
              <a href={GITHUB} target="_blank" rel="noreferrer" className={buttonClass("ghost", "md")}>
                <GithubLogo weight="bold" className="size-4" />
                GitHub
              </a>
            </div>
          </nav>
          <div className="max-w-3xl">
            <h1 className="text-[34px] leading-tight font-semibold tracking-tight sm:text-[44px]">
              Your AI receptionist for every text, DM and email.
            </h1>
            <p className="mt-4 max-w-xl text-[15px] leading-7 text-muted-foreground">
              Inboxclerk puts WhatsApp, Instagram, Messenger, Telegram, Gmail, texts and your website chat in one inbox.
              AI answers your customers within seconds and hands you the conversations that need a person.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <SignIn />
              <a href={GITHUB} target="_blank" rel="noreferrer" className={buttonClass("ghost", "lg")}>
                <GithubLogo weight="bold" className="size-4" />
                Open source
              </a>
            </div>
            {problem && <p className="mt-4 text-[13px] text-destructive">{problem}</p>}
            <p className="mt-5 text-[13px] text-muted-foreground">
              Free and open source, MIT license. Deploy your own copy on Cloudflare's free plan.
            </p>
          </div>
          <div className="space-y-6">
            <p className="text-[13px] text-muted-foreground">
              <AppList />
            </p>
            <div className="grid gap-3 sm:grid-cols-3">
              <Point icon={<ChatCircleDots weight="bold" className="size-4" />} title="Answers within seconds">
                In the customer's own thread, day or night: bookings, prices, opening hours, whatever its job covers.
              </Point>
              <Point icon={<HandPalm weight="bold" className="size-4" />} title="Hands you what needs a person">
                A complaint or a billing question waits under Needs you, with the reason in the AI's own words.
              </Point>
              <Point icon={<Eye weight="bold" className="size-4" />} title="Every word in view">
                See what the AI said and whether it reached them. Take over in one click; hand it back when you're done.
              </Point>
            </div>
          </div>
        </div>

        <Section
          id="how"
          title="How it works"
          lead="Six steps, from connecting an account to a conversation handed back. The AI runs in Superclerk, so it keeps answering while nobody has Inboxclerk open."
        >
          <ol className="grid gap-3 md:grid-cols-2">
            <Step number={1} title="Connect your channels" screen={<ChannelsScreen />}>
              Instagram, Messenger and Gmail connect right here, each with its own sign-in. WhatsApp, Telegram, text
              messages and a website chat set up once in Superclerk and show up here.
            </Step>
            <Step number={2} title="Give the AI its job" screen={<JobScreen />}>
              Pick a ready-made job for the account, name the AI, and say what it handles and what it hands over. It
              answers everyone who writes from the moment you turn it on, and you can change what it's told at any time.
            </Step>
            <Step number={3} title="It answers in the customer's thread" screen={<ThreadScreen />}>
              Within seconds, on the channel they wrote on, from the account they wrote to. When you reply yourself, it
              pauses for 10 minutes so the two of you don't talk over each other.
            </Step>
            <Step number={4} title="What needs you waits for you" screen={<NeedsYouScreen />}>
              When its job says a person should answer, it hands the conversation over with the reason. Needs you holds
              those, from every channel, newest first; Handled by AI holds the rest.
            </Step>
            <Step number={5} title="Take over, or hand it back" screen={<TakeOverScreen />}>
              Take over any conversation and the AI stays out until you hand it back. Quote a customer's message,
              resolve the conversation, or hide it until later.
            </Step>
            <Step number={6} title="Know who's writing" screen={<CustomerScreen />}>
              Their contact sits beside the conversation: stage, tags, emails and phones, your team's notes and their
              other conversations. Link someone you already know, or make a contact in a click.
            </Step>
          </ol>
        </Section>

        <Section
          id="example"
          title="One afternoon at Brightside Cleaning"
          lead="Brightside has Clerky answering WhatsApp, Instagram, Messenger, Telegram, Gmail and text messages. Its job: book cleanings, quote prices and answer questions, and hand billing questions and complaints to the team."
        >
          <ol className="grid gap-1.5">
            <Moment when="2:14 PM" outcome="Answered in 4 s">
              Dana asks on WhatsApp to move Saturday's cleaning to 3pm. Clerky confirms: Saturday at 3pm.
            </Moment>
            <Moment when="2:15 PM" outcome="Answered in 3 s">
              Marco asks on Instagram what a 2-bedroom costs. Clerky quotes $140 and offers a time this week.
            </Moment>
            <Moment when="2:21 PM" outcome="Needs you">
              Priya emails that she was charged twice. Billing is the team's, so Clerky hands it over: "A billing
              question: she was charged twice."
            </Moment>
            <Moment when="2:26 PM" outcome="You replied">
              You open it, with her contact and your team's notes beside it. You refund her and reply in the same Gmail
              thread, as your team.
            </Moment>
            <Moment when="2:28 PM" outcome="Resolved">
              You resolve the conversation. It leaves Needs you.
            </Moment>
            <Moment when="3:02 PM" outcome="Needs you">
              Lena writes on Telegram that the cleaner broke a vase. Clerky hands it over: "Damage report. She's upset."
            </Moment>
            <Moment when="3:05 PM" outcome="Hidden until 9 AM">
              You apologise and ask for a photo. She sends one, and you hide the conversation until tomorrow morning.
            </Moment>
            <Moment when="4:40 PM" outcome="Answered in 2 s">
              A text asks whether Brightside covers Oakland. Clerky: yes, and the first visit is $89.
            </Moment>
            <Moment when="9:47 PM" outcome="Answered in 5 s">
              Sam asks on Messenger whether you're open on Sunday. Nobody's at work; Clerky answers Sundays 10 to 4 and
              offers to book.
            </Moment>
            <Moment when="Next day, 9 AM" outcome="Needs you">
              Lena's conversation comes back into the inbox, with her photo, for you to sort out the vase.
            </Moment>
          </ol>
          <h3 className="mt-10 text-[17px] font-semibold tracking-tight">And a reply that couldn't go out</h3>
          <ol className="mt-4 grid gap-1.5">
            <Moment when="Mon 10:12 AM" outcome="Not sent">
              You answer a WhatsApp customer whose last message was on Friday. The reply comes back Not sent: WhatsApp
              takes a free-form reply only within 24 hours of the customer's last message.
            </Moment>
          </ol>
        </Section>

        <Section
          id="use-cases"
          title="Use cases"
          lead="One inbox, set up four ways. The line under each is what its owner wrote as the AI's job."
        >
          <ul className="grid gap-3 md:grid-cols-2">
            <UseCase
              title="A cleaning company"
              job="Book and move cleanings, quote prices and answer questions about our services. Hand over billing and damage reports."
            >
              Customers book, reschedule and ask about prices at any hour, on WhatsApp, by text and by email. The office
              starts the morning with only what needs a person.
            </UseCase>
            <UseCase
              title="A salon or a clinic"
              job="Answer about services, prices and opening hours, and send our booking link. Hand over medical questions and anyone upset."
            >
              Most Instagram and Messenger DMs are the same few questions. The AI answers them in the customer's own
              thread, and the front desk sees every word it said.
            </UseCase>
            <UseCase
              title="An online shop"
              job="Answer about sizes, shipping and returns. Hand over refunds and orders that went missing."
            >
              Questions about an order arrive by email, DM and website chat. One inbox shows them side by side, and each
              customer's contact keeps their emails, phones and other conversations together.
            </UseCase>
            <UseCase
              title="A restaurant"
              job="Answer about the menu, opening hours and parking, and take table requests. Hand over large parties and catering."
            >
              Guests ask the same things every night. The AI answers while you're in service; large parties and catering
              wait under Needs you for the manager.
            </UseCase>
          </ul>
        </Section>

        <Section
          id="questions"
          title="What happens when…"
          lead="The cases that come up once the AI is answering, and what happens in each."
        >
          <ul className="grid gap-3 md:grid-cols-2">
            <Tile title="You reply while the AI is answering">
              It pauses for 10 minutes, so the two of you don't talk over each other, then picks up again. To keep it
              out, take the conversation over.
            </Tile>
            <Tile title="The AI can't help">
              It hands the conversation over with the reason in its own words. The conversation waits under Needs you,
              and the AI stays out until you hand it back.
            </Tile>
            <Tile title="You need to come back to it later">
              Hide it until they reply, for an hour, until 9 tomorrow morning or until 9 next Monday. It leaves the
              inbox and comes back on its own.
            </Tile>
            <Tile title="A WhatsApp customer wrote over a day ago">
              WhatsApp takes a free-form reply only within 24 hours of their last message. A later reply shows Not sent,
              with why.
            </Tile>
            <Tile title="A channel doesn't confirm a reply">
              The reply says it may have reached them, so you check before sending it again.
            </Tile>
            <Tile title="Your connection drops as you send">
              Send the same words again. Inboxclerk sends them with the first try's key, so the customer gets one reply.
              Notes work the same way.
            </Tile>
            <Tile title="The same person writes on two channels">
              Merge one contact into the other. The one you keep takes the other's emails, phones, notes and
              conversations.
            </Tile>
            <Tile title="A customer sends a photo">
              It shows in the thread by its name. Replies from Inboxclerk are text.
            </Tile>
            <Tile title="You change what the AI is told">
              Saving puts it live at once: the next conversation runs on it.
            </Tile>
            <Tile title="An account is still being tested">
              Only testers get answers from its AI, and each of its conversations says so.
            </Tile>
            <Tile title="A teammate isn't a workspace admin">
              Only admins can approve Inboxclerk's sign-in. It then shows the accounts that admin connected, and replies
              go out as your team.
            </Tile>
            <Tile title="You sign out">
              Inboxclerk's key is revoked at once, just as when you remove it in Superclerk under Settings, Developer
              API.
            </Tile>
          </ul>
        </Section>

        <Section
          id="contacts"
          title="Everyone you talk to"
          lead="Contacts keep what your team knows about each customer, across every channel they write on. They live in your Superclerk workspace."
        >
          <div className="grid grid-cols-1 items-start gap-8 md:grid-cols-2">
            <Bullets
              items={[
                "Search by name, email or phone, and filter by stage and tag.",
                "Each contact has a stage, tags, emails and phones, and your team's notes, newest first.",
                "Every conversation they've had with you, on any channel, one click away.",
                "Link a conversation to someone you already know, or make a contact from it in a click.",
                "Rename, merge duplicates, and archive the ones you're done with.",
              ]}
            />
            <div className="overflow-hidden rounded-2xl bg-surface-soft px-5 pt-5">
              <Screen>
                <ContactsScreen />
              </Screen>
            </div>
          </div>
        </Section>

        <Section
          id="agents"
          title="Your AI agents can work the inbox too"
          lead="Superclerk's MCP server gives Claude Code, Codex, Cursor or any MCP client the same inbox: read conversations, reply to customers, keep contacts."
        >
          <div className="grid grid-cols-1 items-start gap-8 md:grid-cols-2">
            <div className="space-y-6">
              <pre className="rounded-xl bg-surface-soft px-4 py-3.5 font-mono text-[12.5px] leading-6 whitespace-pre-wrap">
                {MCP}
              </pre>
              <Bullets
                items={[
                  "Add the address to your client with a Superclerk API key, or with the address alone if your client signs in with OAuth.",
                  "What an agent does lands in the same inbox: its replies in the thread, its notes on the contact.",
                  "Hand it the conversations under Needs you, and keep the AI on the channels for everything else.",
                ]}
              />
            </div>
            <div className="overflow-hidden rounded-2xl bg-surface-soft px-5 pt-5">
              <Screen>
                <AgentsScreen />
              </Screen>
            </div>
          </div>
        </Section>

        <Section
          id="open-source"
          title="Open source"
          lead="Inboxclerk is MIT-licensed. Read it, fork it, change how it looks, add pages, or run it under your own name."
        >
          <div className="grid grid-cols-1 items-start gap-8 md:grid-cols-2">
            <Bullets
              items={[
                "No database to run: conversations, contacts and AI settings live in your Superclerk workspace.",
                "No developer app to register with Meta or Google: Superclerk connects your accounts.",
                <>
                  The whole server is one file, <Code>worker/index.ts</Code>, built on Hono.
                </>,
                "The pages are React with Vite, TanStack Router and Query, and Tailwind.",
                <>
                  Every call goes through the typed <Code>@superclerk/sdk</Code> from npm.
                </>,
              ]}
            />
            <div className="overflow-hidden rounded-2xl bg-surface-soft px-5 pt-5">
              <Screen>
                <FilesScreen />
              </Screen>
            </div>
          </div>
          <h3 className="mt-12 text-[17px] font-semibold tracking-tight">Build more on the same API</h3>
          <p className="mt-1.5 max-w-2xl text-[14px] leading-6 text-muted-foreground">
            Inboxclerk uses Superclerk's Conversations and Contacts APIs. A fork can use the rest.
          </p>
          <ul className="mt-5 grid gap-3 md:grid-cols-3">
            <Tile title="Deals and tasks">
              Turn a conversation into a deal or a follow-up task. Ask for that access in <Code>SCOPE</Code>, at the top
              of <Code>worker/index.ts</Code>.
            </Tile>
            <Tile title="AI agents">
              Superclerk's MCP server gives an agent the same operations as tools: list conversations, reply, add notes.
            </Tile>
            <Tile title="One SDK">
              <Code>npm install @superclerk/sdk</Code>: every call typed, from listing conversations to replying.
            </Tile>
          </ul>
          <a href={DOCS} target="_blank" rel="noreferrer" className={`mt-5 ${buttonClass("secondary", "lg")}`}>
            Read the Conversations guide
            <ArrowRight weight="bold" className="size-4" />
          </a>
        </Section>

        <Section
          id="deploy"
          title="Deploy your own"
          lead="About two minutes, and Cloudflare's free plan covers it. Your copy, your address, your Superclerk workspace."
        >
          <div className="grid grid-cols-1 items-start gap-8 md:grid-cols-2">
            <div className="space-y-6">
              <ol className="grid gap-1.5">
                {DeploySteps.map((step, index) => (
                  <li key={index} className="flex gap-3 rounded-xl bg-surface-soft px-4 py-3 text-[13.5px] leading-6">
                    <span className="font-medium text-brand tabular-nums">{index + 1}</span>
                    <span>{step}</span>
                  </li>
                ))}
              </ol>
              <div className="flex flex-wrap gap-3">
                <a href={DEPLOY} target="_blank" rel="noreferrer" className={buttonClass("primary", "lg")}>
                  Deploy to Cloudflare
                  <ArrowRight weight="bold" className="size-4" />
                </a>
                <a href={GITHUB} target="_blank" rel="noreferrer" className={buttonClass("ghost", "lg")}>
                  <GithubLogo weight="bold" className="size-4" />
                  View on GitHub
                </a>
              </div>
              <p className="text-[13px] leading-6 text-muted-foreground">
                There's no client secret and no developer console: your copy's own address is its sign-in ID, and
                Superclerk reads <Code>/oauth/client.json</Code> from it.
              </p>
            </div>
            <div className="rounded-2xl bg-surface-soft p-5">
              <p className="text-[15px] font-semibold tracking-tight">Or run it on your computer</p>
              <pre className="mt-3 rounded-xl bg-background px-4 py-3.5 font-mono text-[12.5px] leading-6 whitespace-pre-wrap">
                {`bun install
echo "SESSION_SECRET=$(openssl rand -base64 32)" > .dev.vars
bun run dev`}
              </pre>
              <p className="mt-3 text-[13px] leading-6 text-muted-foreground">
                <Code>bun test</Code> runs the tests and <Code>bun run typecheck</Code> checks the types.
              </p>
            </div>
          </div>
        </Section>

        <Section
          id="security"
          title="Sign-in and your data"
          lead="Your copy of Inboxclerk keeps no data of its own. It signs you in and passes each call to Superclerk."
        >
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1 rounded-xl bg-surface-soft px-4 py-3 text-[13.5px]">
            <span className="font-medium">You</span>
            <span className="text-muted-foreground">Your browser</span>
            <ArrowRight className="size-3.5 text-muted-foreground" />
            <span className="text-muted-foreground">your Inboxclerk, which adds your key</span>
            <ArrowRight className="size-3.5 text-muted-foreground" />
            <Code>api.superclerk.com</Code>
          </p>
          <div className="mt-8">
            <Bullets
              items={[
                "You sign in with Superclerk through OAuth with PKCE, asking only for your inbox, your contacts and connecting accounts. Deals, tasks, workflows and the rest of your workspace stay out of reach.",
                <>
                  The key is sealed with your <Code>SESSION_SECRET</Code> into a cookie page scripts can't read. Signing
                  out revokes it.
                </>,
                "Only workspace admins can approve the sign-in, and the key acts as the admin who did.",
                "New conversations show up within 15 seconds, and new messages in an open conversation within 5. An open tab uses about 20 API requests a minute.",
              ]}
            />
          </div>
        </Section>

        <section aria-labelledby="start-title" className="rounded-2xl bg-surface-soft px-6 py-10 sm:px-10">
          <h2 id="start-title" className="text-[26px] leading-tight font-semibold tracking-tight sm:text-[32px]">
            Let the AI answer first.
          </h2>
          <p className="mt-3 max-w-xl text-[15px] leading-7 text-muted-foreground">
            Sign in with your Superclerk workspace, or deploy your own copy first. New to Superclerk? You'll make an
            account on the way.
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <SignIn />
            <a href={DEPLOY} target="_blank" rel="noreferrer" className={buttonClass("secondary", "lg")}>
              Deploy to Cloudflare
            </a>
          </div>
        </section>

        <footer className="-mt-12 flex flex-wrap items-center justify-between gap-4 text-[13px] text-muted-foreground">
          <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <Wordmark />
            MIT license · Built on the Superclerk API
          </span>
          <span className="flex gap-4">
            <a href={GITHUB} target="_blank" rel="noreferrer" className="hover:text-foreground">
              GitHub
            </a>
            <a href={DOCS} target="_blank" rel="noreferrer" className="hover:text-foreground">
              Docs
            </a>
          </span>
        </footer>
      </main>
    </div>
  )
}
