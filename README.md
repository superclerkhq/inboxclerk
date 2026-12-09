# Inboxclerk

Your AI receptionist for every text, DM and email. One inbox for WhatsApp, Instagram, Messenger, Telegram, Gmail, text messages and your website chat, where AI answers your customers first and hands you the conversations that need a person. Free and open source.

Use it at **[inboxclerk.io](https://inboxclerk.io)**, or deploy your own copy in one click:

[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/superclerkhq/inboxclerk)

Inboxclerk runs on the [Superclerk API](https://docs.superclerk.com). There's no database to run and no developer app to register with Meta or Google: you sign in with Superclerk, your channels connect through it, the AI runs there, and your conversations and contacts live in your Superclerk workspace.

## What's inside

- **The inbox.** Every conversation, newest first, under Needs you, Handled by AI or All, for every channel or one at a time, with search.
- **The thread.** What the customer and the AI said, with delivery status on everything sent. Reply as yourself, quote a customer's message, take a conversation over from the AI, hand it back, resolve it or hide it until later.
- **The customer.** The contact beside the conversation, with their stage, tags, emails and phones, your team's notes and their other conversations. Link someone you already know, or make a contact in a click.
- **Contacts.** Everyone you talk to, with search and filters by stage and tag. Rename, merge duplicates, archive, and open each one's conversations.
- **Channels.** Connect Instagram, Messenger and Gmail right here, set AI up on an account from a ready-made job, change what it's told, or take an account out of the inbox.

## Deploy your own

It takes about two minutes, and Cloudflare's free plan covers it.

1. Click **Deploy to Cloudflare** above and sign in to Cloudflare.
2. Connect GitHub or GitLab. Cloudflare creates a copy of this repo in your account.
3. Cloudflare asks for one secret, `SESSION_SECRET`. Paste any long random string: `openssl rand -base64 32` makes one. Leave `SUPERCLERK_URL` as it is.
4. Deploy, then open the address Cloudflare gives your Worker (it ends in `workers.dev`) and click **Sign in with Superclerk**.

Every push to your copy's `main` branch redeploys it.

**Do I need to create an OAuth app or client key?** No. Your copy's own address is its client ID: when someone signs in, Superclerk reads `https://<your-copy>/oauth/client.json`, which the Worker serves, and the approval page names your copy by its domain.

Rather use the terminal? With [Bun](https://bun.sh):

```sh
bun install
bun run deploy
openssl rand -base64 32 | bunx wrangler secret put SESSION_SECRET
```

## Run it locally

```sh
bun install
echo "SESSION_SECRET=$(openssl rand -base64 32)" > .dev.vars
bun run dev
```

Open <http://localhost:5173> and sign in. Superclerk can't reach your computer to read its address, so a local copy signs in as inboxclerk.io, which allows sending you back to localhost.

The screens live in `src/inbox`, `src/contacts` and `src/channels`, the pieces they share in `src/components/ui.tsx`, the calls to Superclerk in `src/api.ts`, and the whole server is one file, `worker/index.ts`, built on [Hono](https://hono.dev). `bun test` runs its tests and `bun run typecheck` checks the types; CI runs both on every push.

## How sign-in works

**Sign in with Superclerk** sends you to Superclerk with a request like this (spaces and line breaks added):

```
https://api.superclerk.com/oauth/authorize
  ?client_id=https://inboxclerk.io/oauth/client.json
  &redirect_uri=https://inboxclerk.io/oauth/callback
  &scope=inbox:write contacts:write connections:write
  &code_challenge=…
```

- **`client_id` is a URL.** Superclerk fetches it and reads the app's [client metadata document](https://datatracker.ietf.org/doc/draft-ietf-oauth-client-id-metadata-document/): its name and the addresses it may send you back to. Anyone could write any name in that file, so the approval page shows the domain it was fetched from.
- **`scope` is what the app may do.** `inbox:write` covers your Inbox: its accounts, conversations and messages, replying, taking over and handing back, and setting AI up. `contacts:write` covers contacts and their notes and tags. `connections:write` covers connecting accounts. Each includes reading. Deals, tasks, workflows and the rest of your workspace stay out of reach.
- **Allow sends you back with a one-time code.** The Worker trades it, along with a [PKCE](https://oauth.net/2/pkce/) verifier only it knows, for an API key with exactly that access.

Only workspace admins can approve, and the key acts as the admin who did: Inboxclerk shows the accounts that admin connected, and replies go out as your team. Signing out revokes the key; so does removing it in Superclerk under Settings, Developer API. `SCOPE` sits at the top of `worker/index.ts`.

The Worker itself keeps nothing:

```
Browser → worker/index.ts on Cloudflare → api.superclerk.com
```

Your key is encrypted with `SESSION_SECRET` into a cookie that lasts a year, as a standard encrypted JWT ([JWE](https://www.rfc-editor.org/rfc/rfc7516), with [jose](https://github.com/panva/jose)). Page scripts can't read it, and the browser sends it only with Inboxclerk's own requests, over HTTPS. On each call the Worker decrypts it and passes the call on to Superclerk, which enforces the key's scopes: the [backend-for-frontend pattern](https://datatracker.ietf.org/doc/html/draft-ietf-oauth-browser-based-apps) for browser apps.

## AI assistants

Claude Code, Codex, Cursor or any MCP client can work the same inbox through Superclerk's own MCP server. The client asks you to sign in with Superclerk the first time:

```sh
claude mcp add --transport http superclerk https://api.superclerk.com/v1/mcp
```

It offers only the tools your sign-in allows. An API key from Settings, Developer API works too, sent as `Authorization: Bearer <key>`.

## Build on the API

Everything here is the public [Superclerk API](https://docs.superclerk.com/conversations), so your own code can do the same:

```ts
import { Superclerk } from "@superclerk/sdk"

const superclerk = new Superclerk() // reads SUPERCLERK_API_KEY
const { items } = await superclerk.conversations.list({ view: "needs_you" })
for (const conversation of items) {
  await superclerk.conversations.messages.create(conversation.id, { text: "Thanks, we're on it!" })
}
```

## Good to know

- The app checks for news on its own: new conversations show up within 15 seconds, and new messages in the open conversation within 5.
- Superclerk gives a workspace 120 API requests a minute across all its keys and apps. An open Inboxclerk tab uses about 20.
- WhatsApp, Telegram, a website chat and phone lines each have a setup of their own, which happens once in the Superclerk app; they show up here afterwards. Instagram, Messenger and Gmail connect right here.
- An account's messages arrive in the inbox once AI is set up on it. To answer an account yourself alone, set AI up and take each conversation over, or switch its AI off in Superclerk.
- Replies are text. Attachments customers send show by name.
- WhatsApp takes a free-form reply only within 24 hours of the customer's last message; a later one comes back as not sent, with why.

## License

[MIT](./LICENSE). The Claude Code, Codex, Cursor and MCP logos come from [LobeHub Icons](https://github.com/lobehub/lobe-icons), also MIT. Each mark belongs to its owner.
