import { Check, GithubLogo, Plus } from "@phosphor-icons/react"
import { useEffect, useState, type CSSProperties, type ReactNode } from "react"

import { DeskclerkMark } from "@/components/common/deskclerk-mark"
import "./landing.css"

const REPOSITORY = "https://github.com/superclerkhq/deskclerk"
const DEPLOY = `https://deploy.workers.cloudflare.com/?url=${REPOSITORY}`
const SITE = "deskclerk.io"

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

// One cleaning business throughout, so every drawing tells the same afternoon at the same desk.
type Ticket = { channel: string; logo: string; who: string; said: string } & (
  | { answered: string; seconds: number }
  | { handed: string }
)
const DESK: Ticket[] = [
  {
    channel: "WhatsApp",
    logo: "/logos/whatsapp.svg",
    who: "Dana Lee",
    said: "Can I move Saturday’s cleaning to 3pm?",
    answered: "Done: Saturday at 3pm. See you then!",
    seconds: 4,
  },
  {
    channel: "Instagram",
    logo: "/logos/instagram.png",
    who: "Marco Ruiz",
    said: "How much for a 2-bedroom?",
    answered: "A 2-bedroom deep clean is $140. Want a time this week?",
    seconds: 3,
  },
  {
    channel: "Gmail",
    logo: "/logos/gmail.svg",
    who: "Priya Shah",
    said: "I was charged twice for last week.",
    handed: "A billing question: she was charged twice.",
  },
  {
    channel: "Text",
    logo: "/logos/phone.svg",
    who: "+1 415 555 0142",
    said: "Do you cover Oakland?",
    answered: "We do! The first visit is $89.",
    seconds: 2,
  },
  {
    channel: "Messenger",
    logo: "/logos/facebook.svg",
    who: "Sam Ortiz",
    said: "Are you open on Sunday?",
    answered: "Sundays 10 to 4. Shall I book you in?",
    seconds: 5,
  },
  {
    channel: "Telegram",
    logo: "/logos/telegram.svg",
    who: "Lena Koch",
    said: "Your cleaner broke a vase today.",
    handed: "Damage report. She’s upset.",
  },
  {
    channel: "Website chat",
    logo: "/logos/website.svg",
    who: "Visitor",
    said: "Do you bring your own supplies?",
    answered: "Yes, and they’re all eco-friendly.",
    seconds: 3,
  },
]
const VISIBLE = 4

const CONVERSATIONS = [
  {
    name: "Priya Shah",
    logo: "/logos/gmail.svg",
    hue: 330,
    when: "1m",
    text: "I was charged twice for last week.",
    waiting: true,
  },
  {
    name: "Lena Koch",
    logo: "/logos/telegram.svg",
    hue: 45,
    when: "6m",
    text: "Your cleaner broke a vase today.",
    waiting: true,
  },
  { name: "Dana Lee", logo: "/logos/whatsapp.svg", hue: 264, when: "9m", text: "Done: Saturday at 3pm. See you then!" },
  { name: "Marco Ruiz", logo: "/logos/instagram.png", hue: 145, when: "14m", text: "A 2-bedroom deep clean is $140…" },
]
const AT_WORK: [agent: string, logo: string, did: string, when: string][] = [
  ["Claude Code", "/logos/claudecode.svg", "Replied to Priya Shah on Gmail", "2m ago"],
  ["Codex", "/logos/codex.svg", "Added a note on Lena Koch", "18m ago"],
  ["Cursor", "/logos/cursor.svg", "Hid Marco Ruiz’s conversation until Monday", "1h ago"],
]
const FACTS: [title: string, text: string][] = [
  ["MIT licensed", "Read every line, change what you like, run it as your own."],
  ["One Worker, no database", "Deploy a copy on Cloudflare’s free plan in about two minutes."],
  ["No keys to paste", "Sign in with Superclerk. Your sign-in stays sealed in your browser, and signing out ends it."],
]
const FAQ: [question: string, answer: ReactNode][] = [
  [
    "Is Deskclerk free?",
    "Yes. Deskclerk is free and open source under the MIT license. Use it here, or run your own copy on Cloudflare’s free plan. The AI’s replies run on your Superclerk workspace.",
  ],
  [
    "Which channels does it answer?",
    "WhatsApp, Instagram, Messenger, Telegram, Gmail, text messages and your website chat. Instagram, Messenger and Gmail connect right here; the others set up once in Superclerk and show up here.",
  ],
  [
    "When does a conversation come to me?",
    "When the AI’s job says so, such as a complaint or a billing question, or whenever you take one over. It waits under Needs you with the reason. Hand it back when you’re done and the AI picks up where you left off.",
  ],
  [
    "Can my AI agent use it?",
    "Yes. Open AI assistants in Deskclerk for a ready command for Claude Code and Codex, or a server URL and header for Cursor and any other MCP client. Your agent reads conversations, replies and keeps contacts, as you.",
  ],
  [
    "What can Deskclerk see?",
    "Your inbox and your contacts, nothing else in your Superclerk workspace. Signing out ends its access, and disconnects any agent you set up from that browser.",
  ],
]

/** What a visitor sees until this browser signs in to Superclerk: what Deskclerk is, and the way in. */
export function Landing({ problem }: { problem?: string }) {
  return (
    <main className="dk app-viewport">
      <header className="dk-nav">
        <div className="dk-wrap dk-nav-row">
          <a href="/" className="dk-logo">
            <DeskclerkMark className="dk-mark" />
            Deskclerk
          </a>
          <nav className="dk-nav-links">
            <a href={REPOSITORY} className="dk-nav-link">
              <GithubLogo size={17} weight="fill" aria-hidden />
              <span>GitHub</span>
            </a>
            <SignIn className="dk-nav-link dk-hide-narrow">Sign in</SignIn>
            <SignIn className="dk-btn dk-btn-ink dk-btn-sm">Get started free</SignIn>
          </nav>
        </div>
      </header>

      <section className="dk-wrap dk-hero" aria-labelledby="dk-title">
        <div className="dk-hero-text">
          <h1 id="dk-title">Your front desk, open for every message.</h1>
          <p className="dk-lede">
            Deskclerk answers your customers on WhatsApp, Instagram, Messenger, email and text within seconds, and hands
            you the ones that need a person.
          </p>
          {problem && (
            <p role="alert" className="dk-problem">
              {problem}
            </p>
          )}
          <div className="dk-actions">
            <SignIn className="dk-btn dk-btn-ink">Get started free</SignIn>
            <a href={REPOSITORY} className="dk-btn dk-btn-soft">
              <GithubLogo size={17} weight="fill" aria-hidden />
              View the code
            </a>
          </div>
          <p className="dk-fine">Free and open source. Runs on your Superclerk workspace.</p>
        </div>
        <DeskLog />
      </section>

      <section className="dk-band" aria-labelledby="dk-flow">
        <div className="dk-wrap">
          <h2 id="dk-flow" className="dk-h2">
            What happens when a customer writes
          </h2>
          <ol className="dk-flow">
            <li>
              <span className="dk-step">1</span>
              <h3>It lands in one inbox</h3>
              <p>Every channel your customers use, side by side, newest first.</p>
              <ul className="dk-channel-grid" aria-label="Channels">
                {CHANNELS.map(([name, logo]) => (
                  <li key={name}>
                    <img src={logo} alt="" />
                    {name}
                  </li>
                ))}
              </ul>
            </li>
            <li>
              <span className="dk-step">2</span>
              <h3>The AI answers from its job</h3>
              <p>You tell it what to handle. It replies in the customer’s own thread, day or night.</p>
              <div className="dk-job">
                <span>Its job</span>
                Book cleanings, quote prices and answer questions. Hand over billing and complaints.
              </div>
              <p className="dk-bubble dk-out">Sundays 10 to 4. Shall I book you in?</p>
            </li>
            <li>
              <span className="dk-step">3</span>
              <h3>What needs you waits for you</h3>
              <p>It hands over with the reason, and the conversation waits under Needs you.</p>
              <div className="dk-needs">
                <Who name="Priya Shah" hue={330} logo="/logos/gmail.svg" />
                <div>
                  <b>Priya Shah</b>
                  <span>A billing question: she was charged twice.</span>
                </div>
                <i aria-label="Waiting for you" />
              </div>
            </li>
          </ol>
        </div>
      </section>

      <section className="dk-wrap dk-section" aria-labelledby="dk-inbox">
        <div className="dk-split-head">
          <h2 id="dk-inbox" className="dk-h2">
            One inbox, every channel
          </h2>
          <p>
            Needs you, Handled by AI, or everything at once. Open a conversation to see every word the AI said, and the
            customer beside it.
          </p>
        </div>
        <figure className="dk-window">
          <div className="dk-window-bar" aria-hidden>
            <i />
            <i />
            <i />
            <span>{SITE}</span>
          </div>
          <InboxDrawing />
        </figure>
      </section>

      <section className="dk-wrap dk-section" aria-labelledby="dk-control">
        <div className="dk-split-head">
          <h2 id="dk-control" className="dk-h2">
            Every conversation stays yours
          </h2>
          <p>The AI does the routine. You step in whenever you want, and see every word it sent.</p>
        </div>
        <div className="dk-grid">
          <article className="dk-tile dk-tile-tall">
            <h3>Take over in one click</h3>
            <p>Reply yourself and the AI steps back. Hand it back when you’re done.</p>
            <div className="dk-art dk-art-thread">
              <div className="dk-banner">
                <div>
                  <b>Your team has this chat</b>
                  <span>The AI stays out until you hand it back.</span>
                </div>
                <em>Hand back to AI</em>
              </div>
              <div className="dk-thread dk-thread-fill">
                <p className="dk-bubble dk-in">Hi, is today’s cleaning still at 1pm?</p>
                <p className="dk-bubble dk-out">
                  <small>AI</small>
                  Yes, Maria arrives at 1pm. Anything else I can help with?
                </p>
                <p className="dk-bubble dk-in">Your cleaner broke a vase today.</p>
                <p className="dk-bubble dk-mine">
                  <small>You</small>
                  I’m so sorry, Lena. We’ll replace it. Can you send a photo?
                </p>
              </div>
              <div className="dk-compose">
                Reply on Telegram
                <i />
              </div>
            </div>
          </article>
          <article className="dk-tile">
            <h3>Hide it until it matters</h3>
            <p>It comes back on its own when they reply, or at the time you pick.</p>
            <div className="dk-art">
              <ul className="dk-menu" aria-label="Bring it back">
                <li className="dk-menu-head">Bring it back</li>
                <li>When they reply</li>
                <li>
                  In 1 hour <span>4:12 PM</span>
                </li>
                <li className="dk-on">
                  Tomorrow <span>Fri 9:00 AM</span>
                </li>
                <li>
                  Next week <span>Mon 9:00 AM</span>
                </li>
              </ul>
            </div>
          </article>
          <article className="dk-tile">
            <h3>Know who’s writing</h3>
            <p>Their contact and your team’s notes sit beside every conversation.</p>
            <div className="dk-art">
              <div className="dk-contact">
                <Who name="Dana Lee" hue={264} logo="/logos/whatsapp.svg" />
                <div>
                  <b>Dana Lee</b>
                  <span>dana@example.com</span>
                </div>
              </div>
              <p className="dk-chips">
                <span style={{ "--chip": "#1e6b52" } as CSSProperties}>Customer</span>
                <span style={{ "--chip": "#6a60dd" } as CSSProperties}>Every 2 weeks</span>
              </p>
              <p className="dk-note">Side gate code 4412. Prefers afternoons.</p>
            </div>
          </article>
          <article className="dk-tile dk-tile-wide">
            <h3>See what reached them</h3>
            <p>Every reply shows whether it went out, and why not when it didn’t.</p>
            <div className="dk-art dk-statuses">
              <p>
                <span className="dk-bubble dk-mine">See you Saturday at 3!</span>
                <em className="dk-sent">
                  <Check size={12} weight="bold" aria-hidden /> Sent
                </em>
              </p>
              <p>
                <span className="dk-bubble dk-mine">The first visit is $89.</span>
                <em>Sending…</em>
              </p>
              <p>
                <span className="dk-bubble dk-mine">Thanks for booking with us!</span>
                <em className="dk-failed">
                  Not sent: WhatsApp takes a reply only within 24 hours of their last message
                </em>
              </p>
            </div>
          </article>
        </div>
      </section>

      <section className="dk-wrap dk-section dk-agents" aria-labelledby="dk-agents">
        <div className="dk-agents-text">
          <h2 id="dk-agents" className="dk-h2">
            Your agents can work the desk too
          </h2>
          <p>
            Add Deskclerk to Claude Code, Codex, Cursor or any MCP client. It reads your conversations, replies to
            customers and keeps their contacts, as you.
          </p>
          <code className="dk-url">https://{SITE}/mcp</code>
          <ul className="dk-agent-logos" aria-label="Works with">
            {AGENTS.map(([name, logo]) => (
              <li key={name} title={name}>
                <img src={logo} alt={name} />
              </li>
            ))}
          </ul>
        </div>
        <div className="dk-card dk-at-work">
          <p className="dk-at-work-head">Your agents at work</p>
          <ul>
            {AT_WORK.map(([agent, logo, did, when]) => (
              <li key={agent}>
                <img src={logo} alt="" />
                <div>
                  <b>{agent}</b>
                  <span>{did}</span>
                </div>
                <time>{when}</time>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="dk-band" aria-labelledby="dk-open">
        <div className="dk-wrap dk-open">
          <div>
            <h2 id="dk-open" className="dk-h2">
              Open source, and yours to run
            </h2>
            <div className="dk-actions">
              <a href={DEPLOY} className="dk-btn dk-btn-ink">
                Deploy to Cloudflare
              </a>
              <a href={REPOSITORY} className="dk-btn dk-btn-soft">
                <GithubLogo size={17} weight="fill" aria-hidden />
                View on GitHub
              </a>
            </div>
          </div>
          <ul className="dk-facts">
            {FACTS.map(([title, text]) => (
              <li key={title}>
                <b>{title}</b>
                <p>{text}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="dk-wrap dk-section dk-faq" aria-labelledby="dk-faq">
        <h2 id="dk-faq" className="dk-h2">
          Questions
        </h2>
        <div>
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

      <section className="dk-wrap dk-close" aria-labelledby="dk-close">
        <DeskclerkMark className="dk-close-mark" />
        <div>
          <h2 id="dk-close" className="dk-h2">
            Open your front desk
          </h2>
          <p>Free and open source. New to Superclerk? You’ll make an account on the way.</p>
        </div>
        <SignIn className="dk-btn dk-btn-ink">Get started free</SignIn>
      </section>

      <footer className="dk-wrap dk-foot">
        <span className="dk-logo">
          <DeskclerkMark className="dk-mark" />
          Deskclerk
        </span>
        <span className="dk-foot-links">
          <span>MIT licensed</span>
          <a href="https://docs.superclerk.com/conversations">Superclerk API</a>
          <a href={REPOSITORY}>GitHub</a>
        </span>
      </footer>
    </main>
  )
}

/**
 * The desk as messages reach it: each customer, and whether the AI answered or handed it over. A new one arrives every
 * few seconds, the page's one moving part; with reduced motion the desk holds still.
 */
function DeskLog() {
  const [arrived, setArrived] = useState(VISIBLE)
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
    const timer = window.setInterval(() => setArrived((count) => count + 1), 3600)
    return () => window.clearInterval(timer)
  }, [])
  // Newest first; each arrival is its own key, so only the new one plays its entrance.
  const shown = Array.from({ length: VISIBLE }, (_, index) => arrived - 1 - index)
  return (
    <div
      className="dk-desk"
      role="img"
      aria-label="Messages reaching the desk: the AI answers most within seconds, and hands a billing question and a damage report to you"
    >
      <div className="dk-desk-head" aria-hidden>
        <b>Brightside Cleaning</b>
        <span>
          <i /> Open now
        </span>
      </div>
      <ol aria-hidden>
        {shown.map((sequence, index) => {
          const ticket = DESK[sequence % DESK.length]!
          return (
            <li key={sequence} className={index === 0 && arrived > VISIBLE ? "dk-ticket dk-new" : "dk-ticket"}>
              <div className="dk-ticket-who">
                <img src={ticket.logo} alt="" />
                <b>{ticket.who}</b>
                <span>{ticket.channel}</span>
              </div>
              <p className="dk-said">{ticket.said}</p>
              {"answered" in ticket ? (
                <p className="dk-outcome dk-answered">
                  <span>AI answered in {ticket.seconds}s</span>
                  {ticket.answered}
                </p>
              ) : (
                <p className="dk-outcome dk-handed">
                  <span>Handed to you</span>
                  {ticket.handed}
                </p>
              )}
            </li>
          )
        })}
      </ol>
    </div>
  )
}

/** The inbox as the app draws it: the conversations, the one open, and who it's with. */
function InboxDrawing() {
  return (
    <div
      className="dk-inbox"
      role="img"
      aria-label="Deskclerk’s inbox: two conversations need you, one is open beside its customer"
    >
      <div className="dk-inbox-list">
        <p className="dk-inbox-title">All channels</p>
        <p className="dk-tabs">
          <span className="dk-on">Needs you 2</span>
          <span>Handled by AI 9</span>
          <span>All</span>
        </p>
        {CONVERSATIONS.map((conversation, index) => (
          <div key={conversation.name} className={index === 1 ? "dk-convo dk-on" : "dk-convo"}>
            <Who name={conversation.name} hue={conversation.hue} logo={conversation.logo} />
            <div>
              <b>
                {conversation.name}
                <em>{conversation.when}</em>
              </b>
              <p>
                {conversation.waiting ? <i>Handed off: </i> : null}
                {conversation.text}
              </p>
            </div>
            {conversation.waiting ? <span className="dk-dot" /> : null}
          </div>
        ))}
      </div>
      <div className="dk-inbox-thread">
        <div className="dk-inbox-head">
          <Who name="Lena Koch" hue={45} logo="/logos/telegram.svg" />
          <div>
            <b>Lena Koch</b>
            <small>Telegram, Brightside Cleaning</small>
          </div>
          <span className="dk-resolve">
            <Check size={12} weight="bold" aria-hidden /> Resolve
          </span>
        </div>
        <div className="dk-banner">
          <div>
            <b>AI handed this to your team</b>
            <span>Damage report. She’s upset.</span>
          </div>
          <em>Hand back to AI</em>
        </div>
        <div className="dk-thread dk-thread-fill">
          <p className="dk-bubble dk-in">Hi, is today’s cleaning still at 1pm?</p>
          <p className="dk-bubble dk-out">
            <small>AI</small>
            Yes, Maria arrives at 1pm. Anything else I can help with?
          </p>
          <p className="dk-bubble dk-in">Your cleaner broke a vase today.</p>
        </div>
        <div className="dk-compose">
          Reply on Telegram
          <i />
        </div>
      </div>
      <div className="dk-inbox-side">
        <div className="dk-side-card">
          <b>Lena Koch</b>
          <p>lena@example.com</p>
          <p className="dk-chips">
            <span style={{ "--chip": "#1e6b52" } as CSSProperties}>Customer</span>
          </p>
        </div>
        <div className="dk-side-card">
          <b>Notes</b>
          <p>Weekly, Thursdays. Has a cat; keep the study door shut.</p>
        </div>
      </div>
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
    <span className="dk-who" style={style}>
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
