import {
  ArrowRight,
  ArrowUpRight,
  CaretRight,
  ChatsCircle,
  Code,
  FileText,
  FileTs,
  FolderSimple,
  GithubLogo,
  Key,
  LockSimple,
  Plus,
  Robot,
  SignOut,
} from "@phosphor-icons/react"
import type { CSSProperties, ReactNode } from "react"

import { ReplyclerkMark } from "@/components/common/replyclerk-mark"
import "./landing.css"

const REPOSITORY = "https://github.com/superclerkhq/replyclerk"
const DEPLOY = `https://deploy.workers.cloudflare.com/?url=${REPOSITORY}`
const SITE = "replyclerk.com"
const CHANNELS: [name: string, logo: string][] = [
  ["WhatsApp", "/logos/whatsapp.svg"],
  ["Instagram", "/logos/instagram.png"],
  ["Messenger", "/logos/facebook.svg"],
  ["Telegram", "/logos/telegram.svg"],
  ["Gmail", "/logos/gmail.svg"],
  ["Text messages", "/logos/phone.svg"],
  ["Website chat", "/logos/website.svg"],
]
// Clients that take an MCP server's URL with an Authorization header, which is all /mcp asks for.
const AGENTS: [name: string, logo: string][] = [
  ["Claude Code", "/logos/claudecode.svg"],
  ["Codex", "/logos/codex.svg"],
  ["Cursor", "/logos/cursor.svg"],
  ["Grok Build", "/logos/grok.svg"],
  ["Antigravity", "/logos/gemini.svg"],
  ["Any MCP client", "/logos/mcp.svg"],
]

// One example business throughout, so every drawing tells the same afternoon.
const CONVERSATIONS = [
  {
    name: "Dana Lee",
    logo: "/logos/whatsapp.svg",
    hue: 264,
    when: "2m",
    text: "Can I move Saturday's cleaning to 3pm?",
    note: "Handed off",
    waiting: true,
  },
  {
    name: "Marco Ruiz",
    logo: "/logos/instagram.png",
    hue: 145,
    when: "8m",
    text: "Booked for Friday at 10. See you then!",
    note: "",
  },
  {
    name: "Priya Shah",
    logo: "/logos/gmail.svg",
    hue: 330,
    when: "21m",
    text: "Here's the quote for the full house…",
    note: "",
  },
  {
    name: "+1 415 555 0142",
    logo: "/logos/phone.svg",
    hue: 45,
    when: "1h",
    text: "Do you cover Oakland?",
    note: "Your team",
  },
]
const REPLIED = [
  { who: "Dana Lee · WhatsApp", text: "3pm Saturday works. You're all set, and I've noted the side gate code." },
  { who: "Sam Ortiz · Messenger", text: "We're open until 6 today. Want me to book you a slot?" },
  { who: "+1 415 555 0142 · Text", text: "Yes, we cover Oakland. The first visit is $89." },
]

// The repository as it is: the server is one file, and there's no database to set up.
const REPO: [icon: ReactNode, name: string, what: string][] = [
  [<FileTs key="i" size={16} aria-hidden />, "worker/index.ts", "The whole server, one file"],
  [<FolderSimple key="i" size={16} aria-hidden />, "src/components/inbox", "Every screen you use"],
  [<FileTs key="i" size={16} aria-hidden />, "test/worker.test.ts", "Tested on every push"],
  [<FileText key="i" size={16} aria-hidden />, "wrangler.jsonc", "One Worker, no database"],
]
const TRUST: [icon: ReactNode, title: string, text: string][] = [
  [
    <Key key="i" size={16} weight="bold" aria-hidden />,
    "No keys to paste",
    "Sign in with Superclerk. Your channels connect there, and your conversations live in your workspace.",
  ],
  [
    <LockSimple key="i" size={16} weight="bold" aria-hidden />,
    "Only what it needs",
    "Replyclerk sees your inbox and your contacts, nothing else. Your sign-in is sealed in your browser.",
  ],
  [
    <SignOut key="i" size={16} weight="bold" aria-hidden />,
    "Yours to end",
    "Signing out ends Replyclerk’s access, and disconnects the agents you set up from that browser.",
  ],
]

const FAQ: [question: string, answer: ReactNode][] = [
  [
    "Is Replyclerk free?",
    "Yes. Replyclerk is free and open source under the MIT license. Use it here, or run your own copy on Cloudflare’s free plan. The AI’s replies run on your Superclerk workspace.",
  ],
  [
    "Which channels does it answer?",
    "WhatsApp, Instagram, Messenger, Telegram, Gmail, text messages and your website chat. Instagram, Messenger and Gmail connect right here; the others set up once in Superclerk and show up here.",
  ],
  [
    "What does the AI do, and when do I step in?",
    "It answers every customer first, from the job you give it: booking, quoting, answering questions. When it needs a person it hands the conversation to you, and it waits under Needs you. Take any conversation over with one click, and hand it back when you’re done.",
  ],
  [
    "Can my AI agent use it?",
    "Yes. Open AI assistants in Replyclerk for a ready command for Claude Code and Codex, or a server URL and header for Cursor and any other MCP client. Your agent can read conversations, reply and keep contacts.",
  ],
  [
    "Why sign in with Superclerk?",
    "Superclerk is where your channels connect, the AI runs and your conversations live, so there’s no database to run and no developer app to register with Meta or Google.",
  ],
]

/** What a visitor sees until this browser signs in to Superclerk: what Replyclerk is, and the way in. */
export function Landing({ problem }: { problem?: string }) {
  return (
    <main className="lp app-viewport">
      <header className="lp-nav">
        <div className="lp-wrap lp-nav-row">
          <a href="/" className="wordmark lp-logo">
            <ReplyclerkMark className="lp-mark" />
            Replyclerk
          </a>
          <nav className="lp-nav-links">
            <a href={REPOSITORY} className="lp-nav-link">
              <GithubLogo size={17} weight="fill" aria-hidden />
              <span>GitHub</span>
            </a>
            <SignIn className="lp-nav-link lp-nav-signin">Sign in</SignIn>
            <SignIn className="lp-btn lp-btn-dark lp-btn-sm">Get started free</SignIn>
          </nav>
        </div>
      </header>

      <section className="lp-hero" aria-labelledby="lp-title">
        <a href={REPOSITORY} className="lp-pill">
          Free and open source
          <CaretRight size={12} weight="bold" aria-hidden />
        </a>
        <h1 id="lp-title">The inbox where AI answers first</h1>
        <p className="lp-sub">
          Every customer message, from every channel, in one inbox. The AI answers in seconds and hands you the ones
          that need a person.
        </p>
        {problem && (
          <p role="alert" className="lp-problem">
            {problem}
          </p>
        )}
        <div className="lp-actions">
          <SignIn className="lp-btn lp-btn-dark">
            Get started free
            <ArrowRight size={16} weight="bold" aria-hidden />
          </SignIn>
          <a href={REPOSITORY} className="lp-btn lp-btn-soft">
            <GithubLogo size={17} weight="fill" aria-hidden />
            View the code
          </a>
        </div>
        <div className="lp-rows">
          <div className="lp-row">
            <span>Answers on</span>
            <ul>
              {CHANNELS.map(([name, logo]) => (
                <li key={name} title={name}>
                  <img src={logo} alt={name} />
                </li>
              ))}
            </ul>
          </div>
          <div className="lp-row">
            <span>Works with</span>
            <ul>
              {AGENTS.map(([name, logo]) => (
                <li key={name} title={name}>
                  <img src={logo} alt={name} />
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <figure className="lp-shot">
        <div className="lp-shot-bar" aria-hidden>
          <i />
          <i />
          <i />
          <span>{SITE}</span>
        </div>
        <InboxDrawing />
      </figure>

      <section className="lp-section" aria-labelledby="lp-ai">
        <div className="lp-wrap">
          <Head icon={<ChatsCircle weight="bold" />} label="The inbox" id="lp-ai" title="AI answers. You decide.">
            Give the AI a job for each channel, like booking visits or answering questions. It answers everyone at once,
            and you see every word.
          </Head>
          <div className="lp-tools">
            <Tool
              title="Answers in seconds"
              text="Day or night, every customer gets an answer while they’re still there."
            >
              <div className="lp-bubbles">
                <p className="lp-bubble lp-in">Do you have anything tomorrow morning?</p>
                <p className="lp-bubble lp-out">
                  <small>AI</small>
                  Yes, 9am or 11am. Which works for you?
                </p>
                <p className="lp-bubble lp-in">9 please!</p>
              </div>
            </Tool>
            <Tool
              title="Hands you what needs a person"
              text="A refund, a complaint, a tricky quote: it waits under Needs you, with why."
            >
              {CONVERSATIONS.slice(0, 2).map((conversation, index) => (
                <Conversation key={conversation.name} {...conversation} on={index === 0} />
              ))}
            </Tool>
            <Tool
              title="Take over in one click"
              text="Reply yourself, and the AI steps back. Hand it back when you’re done."
            >
              <div className="lp-banner">
                <span>
                  <b>Your team has this chat</b>
                  <br />
                  The AI stays out until you hand it back.
                </span>
              </div>
              <p className="lp-bubble lp-out" style={{ marginTop: 12, marginLeft: "auto" }}>
                <small>You</small>
                Of course, I’ve refunded the visit. Sorry about that!
              </p>
            </Tool>
          </div>
        </div>
      </section>

      <section className="lp-section" aria-labelledby="lp-agents">
        <div className="lp-wrap">
          <Head
            icon={<Robot weight="bold" />}
            label="AI agents"
            id="lp-agents"
            title="Or let your own agent work the inbox"
          >
            Add Replyclerk to your agent as an MCP server. It reads your conversations, replies to customers and keeps
            their contacts, as you.
          </Head>
          <ul className="lp-agents">
            {AGENTS.map(([name, logo]) => (
              <li key={name}>
                <img src={logo} alt="" />
                {name}
              </li>
            ))}
          </ul>
          <div className="lp-agent">
            <div className="lp-term" aria-label="Claude Code answering three customers through Replyclerk" role="img">
              <div className="lp-term-bar">
                <i />
                <i />
                <i />
              </div>
              <p className="lp-term-cmd">
                <span>$</span> claude mcp add --transport http replyclerk https://{SITE}/mcp --header "Authorization:
                Bearer ••••"
              </p>
              <p className="lp-term-ask">
                <span>&gt;</span> Answer everyone waiting on me. Move Dana to 3pm Saturday, and tell new customers the
                first visit is $89
              </p>
              {["Dana Lee", "Sam Ortiz", "+1 415 555 0142"].map((who) => (
                <p key={who} className="lp-term-tool">
                  <span>●</span> send_conversation_message <em>{who}</em>
                </p>
              ))}
              <p className="lp-term-done">Replied to 3 customers. Nothing is waiting on you.</p>
              <p className="lp-term-next">
                <span>&gt;</span> <i />
              </p>
            </div>
            <div className="lp-card lp-queue">
              <div className="lp-queue-head">
                <b>Sent</b>
                <span>
                  <img src="/logos/claudecode.svg" alt="" />
                  By Claude Code
                </span>
              </div>
              <ul>
                {REPLIED.map((reply) => (
                  <li key={reply.who}>
                    <span className="lp-queue-when">{reply.who}</span>
                    <p>{reply.text}</p>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      <section className="lp-section" aria-labelledby="lp-open">
        <div className="lp-wrap">
          <div className="lp-src">
            <div className="lp-src-text">
              <span className="lp-label">
                <Code weight="bold" />
                Open source
              </span>
              <h2 id="lp-open">Open source, and yours to run</h2>
              <p>
                MIT licensed, with no database to run. Deploy your own copy on Cloudflare’s free plan in about two
                minutes.
              </p>
              <div className="lp-src-actions">
                <a href={DEPLOY} className="lp-btn lp-btn-dark">
                  Deploy to Cloudflare
                  <ArrowUpRight size={15} weight="bold" aria-hidden />
                </a>
                <a href={REPOSITORY} className="lp-btn lp-btn-soft">
                  <GithubLogo size={17} weight="fill" aria-hidden />
                  View on GitHub
                </a>
              </div>
            </div>
            <div className="lp-card lp-repo" role="img" aria-label="The replyclerk repository on GitHub">
              <div className="lp-repo-head">
                <GithubLogo size={18} weight="fill" aria-hidden />
                <span>
                  superclerkhq / <b>replyclerk</b>
                </span>
                <em>MIT</em>
              </div>
              <ul>
                {REPO.map(([icon, name, what]) => (
                  <li key={name}>
                    {icon}
                    <code>{name}</code>
                    <span>{what}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
          <ul className="lp-trust">
            {TRUST.map(([icon, title, text]) => (
              <li key={title}>
                <span className="lp-trust-icon">{icon}</span>
                <b>{title}</b>
                <p>{text}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="lp-section" aria-labelledby="lp-faq">
        <div className="lp-wrap lp-faq">
          <h2 id="lp-faq">Questions?</h2>
          {FAQ.map(([question, answer], i) => (
            <details key={question} open={i === 0}>
              <summary>
                {question}
                <Plus size={16} weight="bold" aria-hidden />
              </summary>
              <p>{answer}</p>
            </details>
          ))}
        </div>
      </section>

      <section className="lp-close" aria-labelledby="lp-close">
        <h2 id="lp-close">Let the AI answer first</h2>
        <p>Free and open source. New to Superclerk? You’ll make an account on the way.</p>
        <SignIn className="lp-btn lp-btn-dark">
          Get started free
          <ArrowRight size={16} weight="bold" aria-hidden />
        </SignIn>
      </section>

      <footer className="lp-wrap lp-foot">
        <span className="wordmark lp-logo">
          <ReplyclerkMark className="lp-mark" />
          Replyclerk
        </span>
        <span className="lp-foot-links">
          <span>MIT licensed</span>
          <a href="https://docs.superclerk.com/conversations">Superclerk API</a>
          <a href={REPOSITORY}>GitHub</a>
        </span>
      </footer>
    </main>
  )
}

/** The inbox as the app draws it: the conversations, the one open, and who it's with. */
function InboxDrawing() {
  return (
    <div
      className="lp-inbox"
      role="img"
      aria-label="Replyclerk’s inbox: four conversations, one open beside its customer"
    >
      <div className="lp-inbox-list">
        <p className="lp-inbox-title">All channels</p>
        <p className="lp-inbox-tabs">
          <span className="lp-on">Needs you 2</span>
          <span>Handled by AI 9</span>
          <span>All</span>
        </p>
        {CONVERSATIONS.map((conversation, index) => (
          <Conversation key={conversation.name} {...conversation} on={index === 0} />
        ))}
      </div>
      <div className="lp-inbox-thread">
        <div className="lp-inbox-head">
          <Who name="Dana Lee" hue={264} logo="/logos/whatsapp.svg" />
          <div>
            <b>Dana Lee</b>
            <small>WhatsApp · Brightside Cleaning</small>
          </div>
          <span className="lp-take">✓ Resolve</span>
        </div>
        <div className="lp-banner">
          <span>
            <b>AI handed this to your team</b> · She wants to change a booked visit.
          </span>
          <em>Hand back to AI</em>
        </div>
        <div className="lp-bubbles">
          <p className="lp-bubble lp-in">Hi! Is my cleaning still on for Saturday?</p>
          <p className="lp-bubble lp-out">
            <small>AI</small>
            Yes, Saturday at 10am at 42 Elm St. Anything else I can help with?
          </p>
          <p className="lp-bubble lp-in">Can I move Saturday’s cleaning to 3pm?</p>
        </div>
        <div className="lp-reply">
          Reply on WhatsApp
          <i />
        </div>
      </div>
      <div className="lp-inbox-side">
        <div className="lp-side-card">
          <b>Dana Lee</b>
          <p>dana@example.com</p>
          <span className="lp-chip" style={{ color: "#15803d" }}>
            Customer
          </span>
          <span className="lp-chip" style={{ color: "#6a60dd" }}>
            Every 2 weeks
          </span>
        </div>
        <div className="lp-side-card">
          <b>Notes</b>
          <p>Side gate code 4412. Prefers afternoons.</p>
        </div>
      </div>
    </div>
  )
}

function Conversation({
  name,
  logo,
  hue,
  when,
  text,
  note,
  waiting = false,
  on,
}: {
  name: string
  logo: string
  hue: number
  when: string
  text: string
  note: string
  waiting?: boolean
  on: boolean
}) {
  return (
    <div className={on ? "lp-convo lp-on" : "lp-convo"}>
      <Who name={name} hue={hue} logo={logo} />
      <div>
        <b>
          {name}
          <em>{when}</em>
        </b>
        <p>
          {note ? <i>{note} · </i> : null}
          {text}
        </p>
      </div>
      {waiting ? <span className="lp-dot" /> : null}
    </div>
  )
}

function Who({ name, hue, logo }: { name: string; hue: number; logo: string }) {
  const tint = `oklch(0.62 0.16 ${hue})`
  const style: CSSProperties = {
    backgroundColor: `color-mix(in oklch, ${tint} 15%, white)`,
    color: `color-mix(in oklch, ${tint} 78%, black)`,
  }
  const letters = name.replace(/[^\p{L}\s]/gu, "").trim()
  return (
    <span className="lp-who" style={style}>
      {letters
        ? letters
            .split(/\s+/)
            .map((word) => word[0])
            .slice(0, 2)
            .join("")
        : "#"}
      <img src={logo} alt="" />
    </span>
  )
}

function SignIn({ className, children }: { className: string; children: ReactNode }) {
  return (
    <form method="post" action="/oauth/signin" className="contents">
      <button type="submit" className={className}>
        {children}
      </button>
    </form>
  )
}

function Head({
  icon,
  label,
  id,
  title,
  children,
}: {
  icon: ReactNode
  label: string
  id: string
  title: string
  children: ReactNode
}) {
  return (
    <div className="lp-head">
      <span className="lp-label">
        {icon}
        {label}
      </span>
      <h2 id={id}>{title}</h2>
      <p>{children}</p>
    </div>
  )
}

function Tool({ title, text, children }: { title: string; text: string; children: ReactNode }) {
  return (
    <article className="lp-tool">
      <h3>{title}</h3>
      <p>{text}</p>
      <div className="lp-tool-art">{children}</div>
    </article>
  )
}
