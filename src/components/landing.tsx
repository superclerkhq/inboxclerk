import { Check, GithubLogo, Plus } from "@phosphor-icons/react"
import { useEffect, useState, type CSSProperties, type ReactNode } from "react"

import { InboxclerkMark } from "@/components/common/inboxclerk-mark"
import "./landing.css"

const REPOSITORY = "https://github.com/superclerkhq/inboxclerk"
const DEPLOY = `https://deploy.workers.cloudflare.com/?url=${REPOSITORY}`
const SITE = "inboxclerk.io"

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

// One cleaning business throughout, so every drawing tells the same afternoon in the same inbox.
type Ticket = { channel: string; logo: string; who: string; said: string } & (
  | { answered: string; seconds: number }
  | { handed: string }
)
const ARRIVALS: Ticket[] = [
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
    "Is Inboxclerk free?",
    "Yes. Inboxclerk is free and open source under the MIT license. Use it here, or run your own copy on Cloudflare’s free plan. The AI’s replies run on your Superclerk workspace.",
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
    "Yes. Open AI assistants in Inboxclerk for a ready command for Claude Code and Codex, or a server URL and header for Cursor and any other MCP client. Your agent reads conversations, replies and keeps contacts, as you.",
  ],
  [
    "What can Inboxclerk see?",
    "Your inbox and your contacts, nothing else in your Superclerk workspace. Signing out ends its access, and disconnects any agent you set up from that browser.",
  ],
]

/** What a visitor sees until this browser signs in to Superclerk: what Inboxclerk is, and the way in. */
export function Landing({ problem }: { problem?: string }) {
  return (
    <main className="ib app-viewport">
      <header className="ib-nav">
        <div className="ib-wrap ib-nav-row">
          <a href="/" className="ib-logo">
            <InboxclerkMark className="ib-mark" />
            Inboxclerk
          </a>
          <nav className="ib-nav-links">
            <a href={REPOSITORY} className="ib-nav-link">
              <GithubLogo size={17} weight="fill" aria-hidden />
              <span>GitHub</span>
            </a>
            <SignIn className="ib-nav-link ib-hide-narrow">Sign in</SignIn>
            <SignIn className="ib-btn ib-btn-ink ib-btn-sm">Get started free</SignIn>
          </nav>
        </div>
      </header>

      <section className="ib-wrap ib-hero" aria-labelledby="ib-title">
        <div className="ib-hero-text">
          <h1 id="ib-title">Your AI receptionist for every text, DM and email.</h1>
          <p className="ib-lede">
            Inboxclerk puts WhatsApp, Instagram, Messenger, email and texts in one inbox. It answers your customers
            within seconds, and hands you the ones that need a person.
          </p>
          {problem && (
            <p role="alert" className="ib-problem">
              {problem}
            </p>
          )}
          <div className="ib-actions">
            <SignIn className="ib-btn ib-btn-ink">Get started free</SignIn>
            <a href={REPOSITORY} className="ib-btn ib-btn-soft">
              <GithubLogo size={17} weight="fill" aria-hidden />
              View the code
            </a>
          </div>
          <p className="ib-fine">Free and open source. Runs on your Superclerk workspace.</p>
        </div>
        <MessageLog />
      </section>

      <section className="ib-band" aria-labelledby="ib-flow">
        <div className="ib-wrap">
          <h2 id="ib-flow" className="ib-h2">
            What happens when a customer writes
          </h2>
          <ol className="ib-flow">
            <li>
              <span className="ib-step">1</span>
              <h3>It lands in one inbox</h3>
              <p>Every channel your customers use, side by side, newest first.</p>
              <ul className="ib-channel-grid" aria-label="Channels">
                {CHANNELS.map(([name, logo]) => (
                  <li key={name}>
                    <img src={logo} alt="" />
                    {name}
                  </li>
                ))}
              </ul>
            </li>
            <li>
              <span className="ib-step">2</span>
              <h3>The AI answers from its job</h3>
              <p>You tell it what to handle. It replies in the customer’s own thread, day or night.</p>
              <div className="ib-job">
                <span>Its job</span>
                Book cleanings, quote prices and answer questions. Hand over billing and complaints.
              </div>
              <p className="ib-bubble ib-out">Sundays 10 to 4. Shall I book you in?</p>
            </li>
            <li>
              <span className="ib-step">3</span>
              <h3>What needs you waits for you</h3>
              <p>It hands over with the reason, and the conversation waits under Needs you.</p>
              <div className="ib-needs">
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

      <section className="ib-wrap ib-section" aria-labelledby="ib-inbox">
        <div className="ib-split-head">
          <h2 id="ib-inbox" className="ib-h2">
            One inbox, every channel
          </h2>
          <p>
            Needs you, Handled by AI, or everything at once. Open a conversation to see every word the AI said, and the
            customer beside it.
          </p>
        </div>
        <figure className="ib-window">
          <div className="ib-window-bar" aria-hidden>
            <i />
            <i />
            <i />
            <span>{SITE}</span>
          </div>
          <InboxDrawing />
        </figure>
      </section>

      <section className="ib-wrap ib-section" aria-labelledby="ib-control">
        <div className="ib-split-head">
          <h2 id="ib-control" className="ib-h2">
            Every conversation stays yours
          </h2>
          <p>The AI does the routine. You step in whenever you want, and see every word it sent.</p>
        </div>
        <div className="ib-grid">
          <article className="ib-tile ib-tile-tall">
            <h3>Take over in one click</h3>
            <p>Reply yourself and the AI steps back. Hand it back when you’re done.</p>
            <div className="ib-art ib-art-thread">
              <div className="ib-banner">
                <div>
                  <b>Your team has this chat</b>
                  <span>The AI stays out until you hand it back.</span>
                </div>
                <em>Hand back to AI</em>
              </div>
              <div className="ib-thread ib-thread-fill">
                <p className="ib-bubble ib-in">Hi, is today’s cleaning still at 1pm?</p>
                <p className="ib-bubble ib-out">
                  <small>AI</small>
                  Yes, Maria arrives at 1pm. Anything else I can help with?
                </p>
                <p className="ib-bubble ib-in">Your cleaner broke a vase today.</p>
                <p className="ib-bubble ib-mine">
                  <small>You</small>
                  I’m so sorry, Lena. We’ll replace it. Can you send a photo?
                </p>
              </div>
              <div className="ib-compose">
                Reply on Telegram
                <i />
              </div>
            </div>
          </article>
          <article className="ib-tile">
            <h3>Hide it until it matters</h3>
            <p>It comes back on its own when they reply, or at the time you pick.</p>
            <div className="ib-art">
              <ul className="ib-menu" aria-label="Bring it back">
                <li className="ib-menu-head">Bring it back</li>
                <li>When they reply</li>
                <li>
                  In 1 hour <span>4:12 PM</span>
                </li>
                <li className="ib-on">
                  Tomorrow <span>Fri 9:00 AM</span>
                </li>
                <li>
                  Next week <span>Mon 9:00 AM</span>
                </li>
              </ul>
            </div>
          </article>
          <article className="ib-tile">
            <h3>Know who’s writing</h3>
            <p>Their contact and your team’s notes sit beside every conversation.</p>
            <div className="ib-art">
              <div className="ib-contact">
                <Who name="Dana Lee" hue={264} logo="/logos/whatsapp.svg" />
                <div>
                  <b>Dana Lee</b>
                  <span>dana@example.com</span>
                </div>
              </div>
              <p className="ib-chips">
                <span style={{ "--chip": "#1e6b52" } as CSSProperties}>Customer</span>
                <span style={{ "--chip": "#6a60dd" } as CSSProperties}>Every 2 weeks</span>
              </p>
              <p className="ib-note">Side gate code 4412. Prefers afternoons.</p>
            </div>
          </article>
          <article className="ib-tile ib-tile-wide">
            <h3>See what reached them</h3>
            <p>Every reply shows whether it went out, and why not when it didn’t.</p>
            <div className="ib-art ib-statuses">
              <p>
                <span className="ib-bubble ib-mine">See you Saturday at 3!</span>
                <em className="ib-sent">
                  <Check size={12} weight="bold" aria-hidden /> Sent
                </em>
              </p>
              <p>
                <span className="ib-bubble ib-mine">The first visit is $89.</span>
                <em>Sending…</em>
              </p>
              <p>
                <span className="ib-bubble ib-mine">Thanks for booking with us!</span>
                <em className="ib-failed">
                  Not sent: WhatsApp takes a reply only within 24 hours of their last message
                </em>
              </p>
            </div>
          </article>
        </div>
      </section>

      <section className="ib-wrap ib-section ib-agents" aria-labelledby="ib-agents">
        <div className="ib-agents-text">
          <h2 id="ib-agents" className="ib-h2">
            Your agents can work the inbox too
          </h2>
          <p>
            Add Inboxclerk to Claude Code, Codex, Cursor or any MCP client. It reads your conversations, replies to
            customers and keeps their contacts, as you.
          </p>
          <code className="ib-url">https://{SITE}/mcp</code>
          <ul className="ib-agent-logos" aria-label="Works with">
            {AGENTS.map(([name, logo]) => (
              <li key={name} title={name}>
                <img src={logo} alt={name} />
              </li>
            ))}
          </ul>
        </div>
        <div className="ib-card ib-at-work">
          <p className="ib-at-work-head">Your agents at work</p>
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

      <section className="ib-band" aria-labelledby="ib-open">
        <div className="ib-wrap ib-open">
          <div>
            <h2 id="ib-open" className="ib-h2">
              Open source, and yours to run
            </h2>
            <div className="ib-actions">
              <a href={DEPLOY} className="ib-btn ib-btn-ink">
                Deploy to Cloudflare
              </a>
              <a href={REPOSITORY} className="ib-btn ib-btn-soft">
                <GithubLogo size={17} weight="fill" aria-hidden />
                View on GitHub
              </a>
            </div>
          </div>
          <ul className="ib-facts">
            {FACTS.map(([title, text]) => (
              <li key={title}>
                <b>{title}</b>
                <p>{text}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="ib-wrap ib-section ib-faq" aria-labelledby="ib-faq">
        <h2 id="ib-faq" className="ib-h2">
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

      <section className="ib-wrap ib-close" aria-labelledby="ib-close">
        <InboxclerkMark className="ib-close-mark" />
        <div>
          <h2 id="ib-close" className="ib-h2">
            Let the AI answer first
          </h2>
          <p>Free and open source. New to Superclerk? You’ll make an account on the way.</p>
        </div>
        <SignIn className="ib-btn ib-btn-ink">Get started free</SignIn>
      </section>

      <footer className="ib-wrap ib-foot">
        <span className="ib-logo">
          <InboxclerkMark className="ib-mark" />
          Inboxclerk
        </span>
        <span className="ib-foot-links">
          <span>MIT licensed</span>
          <a href="https://docs.superclerk.com/conversations">Superclerk API</a>
          <a href={REPOSITORY}>GitHub</a>
        </span>
      </footer>
    </main>
  )
}

/**
 * Messages as they reach the business: each customer, and whether the AI answered or handed it over. A new one arrives every
 * few seconds, the page's one moving part; with reduced motion it holds still.
 */
function MessageLog() {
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
      className="ib-log"
      role="img"
      aria-label="Messages reaching the inbox: the AI answers most within seconds, and hands a billing question and a damage report to you"
    >
      <div className="ib-log-head" aria-hidden>
        <b>Brightside Cleaning</b>
        <span>
          <i /> Open now
        </span>
      </div>
      <ol aria-hidden>
        {shown.map((sequence, index) => {
          const ticket = ARRIVALS[sequence % ARRIVALS.length]!
          return (
            <li key={sequence} className={index === 0 && arrived > VISIBLE ? "ib-ticket ib-new" : "ib-ticket"}>
              <div className="ib-ticket-who">
                <img src={ticket.logo} alt="" />
                <b>{ticket.who}</b>
                <span>{ticket.channel}</span>
              </div>
              <p className="ib-said">{ticket.said}</p>
              {"answered" in ticket ? (
                <p className="ib-outcome ib-answered">
                  <span>AI answered in {ticket.seconds}s</span>
                  {ticket.answered}
                </p>
              ) : (
                <p className="ib-outcome ib-handed">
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
      className="ib-inbox"
      role="img"
      aria-label="Inboxclerk’s inbox: two conversations need you, one is open beside its customer"
    >
      <div className="ib-inbox-list">
        <p className="ib-inbox-title">All channels</p>
        <p className="ib-tabs">
          <span className="ib-on">Needs you 2</span>
          <span>Handled by AI 9</span>
          <span>All</span>
        </p>
        {CONVERSATIONS.map((conversation, index) => (
          <div key={conversation.name} className={index === 1 ? "ib-convo ib-on" : "ib-convo"}>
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
            {conversation.waiting ? <span className="ib-dot" /> : null}
          </div>
        ))}
      </div>
      <div className="ib-inbox-thread">
        <div className="ib-inbox-head">
          <Who name="Lena Koch" hue={45} logo="/logos/telegram.svg" />
          <div>
            <b>Lena Koch</b>
            <small>Telegram, Brightside Cleaning</small>
          </div>
          <span className="ib-resolve">
            <Check size={12} weight="bold" aria-hidden /> Resolve
          </span>
        </div>
        <div className="ib-banner">
          <div>
            <b>AI handed this to your team</b>
            <span>Damage report. She’s upset.</span>
          </div>
          <em>Hand back to AI</em>
        </div>
        <div className="ib-thread ib-thread-fill">
          <p className="ib-bubble ib-in">Hi, is today’s cleaning still at 1pm?</p>
          <p className="ib-bubble ib-out">
            <small>AI</small>
            Yes, Maria arrives at 1pm. Anything else I can help with?
          </p>
          <p className="ib-bubble ib-in">Your cleaner broke a vase today.</p>
        </div>
        <div className="ib-compose">
          Reply on Telegram
          <i />
        </div>
      </div>
      <div className="ib-inbox-side">
        <div className="ib-side-card">
          <b>Lena Koch</b>
          <p>lena@example.com</p>
          <p className="ib-chips">
            <span style={{ "--chip": "#1e6b52" } as CSSProperties}>Customer</span>
          </p>
        </div>
        <div className="ib-side-card">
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
    <span className="ib-who" style={style}>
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
