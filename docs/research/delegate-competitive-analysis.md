# Delegate competitive analysis

## Verdict

The original Delegate concept is not differentiated enough.

Grok Bot can already run continuously on a cloud computer, use persistent
browser sessions, coordinate several bots, learn routines, stop for approvals,
and finish work inside websites. Its official AgentMail plugin lets a bot create
an inbox, sign up for services, receive verification codes, and finish account
creation. Sources: [Grok Bot announcement](https://x.ai/news/introducing-grok-bot),
[Grok Bot documentation](https://docs.x.ai/grok-bot/overview), and
[AgentMail's Grok Bot integration](https://www.agentmail.to/blog/give-grok-bot-email-address).

Building a weaker version of that flow inside a prettier consumer app will not
win. The useful gap is ownership and control after the task finishes.

Delegate should become a **relationship wallet for agent-run accounts**:

> Every company relationship gets its own identity, browser access, rules,
> history, owners, and kill switch. The relationship belongs to the person, not
> to the bot that created it.

This makes Delegate complementary to Grok Bot, ChatGPT, Manus, Claude, or a
future agent. It no longer competes on general agent capability.

## Direct competitors

### Grok Bot plus AgentMail

This is the strongest direct substitute.

Grok Bot already has:

- a persistent cloud computer with browser and terminal access;
- long-running background work;
- learned routines;
- several bots working in parallel;
- bot-to-bot messages and group chats;
- approval rules for messages, purchases, deletion, and legal terms;
- browser sessions and command-line credentials shared across a user's bots;
- an official AgentMail plugin with 24 email tools;
- agent-owned inboxes and account verification flows.

Sources: [Introducing Grok Bot](https://x.ai/news/introducing-grok-bot),
[Grok Bot plans and use cases](https://x.ai/news/grok-bot-more-plans),
[approvals, security, and privacy](https://docs.x.ai/grok-bot/approvals-security-and-privacy),
and [AgentMail for Grok Bot](https://docs.agentmail.to/integrations/grokbot).

Its documented limits create the opening:

- All bots for one user share the same cloud computer. Files, browser sessions,
  and command-line credentials are available across the bot roster.
- The documentation tells users not to treat separate bots as a security
  boundary.
- Sharing a bot creates a copy. It does not share the original computer,
  logins, history, or relationships.
- Deleting a bot can leave shared files and sign-ins on the computer.
- The AgentMail connection lets a bot read inboxes created by other bots on the
  same AgentMail account.
- The team audit view is documented as a future feature.

Sources: [security boundary](https://docs.x.ai/grok-bot/approvals-security-and-privacy),
[creating and managing bots](https://docs.x.ai/grok-bot/bots),
[teams and enterprises](https://docs.x.ai/grok-bot/teams-and-enterprises), and
[AgentMail's plugin scope](https://www.agentmail.to/blog/give-grok-bot-email-address).

**Implication:** Grok owns agents and computers. It does not yet document an
isolated, portable object for a single service relationship.

### ChatGPT agent

ChatGPT agent can research, use a remote visual browser, access connectors,
schedule completed tasks, preserve browser cookies, and stop before purchases
or other consequential actions. Users take over the browser to enter login
information, and OpenAI provides a control that clears browsing data and signs
out all active website sessions. Source: [ChatGPT agent announcement](https://openai.com/index/introducing-chatgpt-agent/).

This is strong task execution, but the public product description does not give
the agent its own email identity or model accounts as durable relationships.
The session belongs to ChatGPT and the human's logged-in websites.

### Manus

Manus has scheduled work, persistent cloud computers, connected apps, run
history, and web apps with scheduled actions. A cloud computer keeps files and
software across tasks. Sources: [Scheduled Tasks 2.0](https://manus.im/blog/manus-schedules)
and [Cloud Computer](https://manus.im/blog/manus-cloud-computer).

Manus is another general execution system. Its product model centers on tasks,
projects, schedules, and cloud computers. It does not advertise consumer-owned,
portable service relationships.

### Perplexity Comet

Comet is a browser with an assistant that can use the current tabs, fill forms,
compare products, add groceries to a cart, use Gmail and Calendar, and remember
browsing activity. Source: [Comet advice and use cases](https://www.perplexity.ai/help-center/comet/en/articles/11732243-advice-and-use-cases).

Comet works through the person's browser and existing accounts. It reduces
browser work, but it does not give the agent a separate identity.

## Adjacent competitors

### Apple Hide My Email and DuckDuckGo Email Protection

Apple can create a unique address for each app or website, forward messages,
hide the real address in replies, and deactivate an address. DuckDuckGo creates
private forwarding addresses and removes email trackers. Sources:
[Apple Hide My Email](https://support.apple.com/guide/icloud/what-you-can-do-with-icloud-and-hide-my-email-mme38e1602db/icloud)
and [DuckDuckGo Email Protection](https://duckduckgo.com/duckduckgo-help-pages/email-protection).

These products already own the simple privacy pitch. Delegate cannot win with
"never give a company your real email." Both products still forward messages
to the person and leave the person responsible for the account.

### 1Password

1Password is the strongest access and security competitor. It now gives AI
agents task-scoped credentials, keeps secrets outside model context, records
credential delivery, and works with Claude, OpenAI, Browserbase, Kernel, and
Perplexity. Its Claude integration locks the vault when an agent takes control
and exposes only credentials approved for that task. Sources:
[1Password for Claude](https://1password.com/press/2026/july/1password-for-claude),
[Credential Broker](https://1password.com/product/credential-broker), and
[Unified Access](https://1password.com/blog/introducing-1password-unified-access).

Delegate should not build a password manager or claim stronger secret handling.
It should use a credential provider when real credentials enter scope.
1Password controls who may use a credential. Delegate can control what a
company relationship means to a person or household.

### Kernel and Browserbase

Kernel Managed Auth gives agents scoped, persistent login access with consent,
2FA, SSO, and 1Password. It keeps credentials outside the model and can revoke
access by ending a browser session. Browserbase combines persistent browser
identity, Web Bot Auth, 1Password access, and session recordings. Sources:
[Kernel Managed Auth](https://www.kernel.sh/blog/auth),
[Browserbase agent identity](https://www.browserbase.com/blog/identity), and
[Browserbase platform](https://www.browserbase.com/blog/platform).

These companies already provide the browser and identity infrastructure that
the original Delegate brief proposed. They sell building blocks, not a household
consumer product. Competing with them would turn the hackathon entry into a
developer tool.

## Capability matrix

| Capability                        | Grok Bot plus AgentMail              | ChatGPT agent              | Comet                   | Apple or DuckDuckGo          | 1Password plus agent               | Delegate target                                     |
| --------------------------------- | ------------------------------------ | -------------------------- | ----------------------- | ---------------------------- | ---------------------------------- | --------------------------------------------------- |
| Persistent browser work           | Yes                                  | Yes                        | Human browser           | No                           | Through partners                   | Use a provider                                      |
| Agent-owned inbox                 | Yes                                  | Not documented             | No                      | No, forwarding alias         | No                                 | Yes                                                 |
| Creates service accounts          | Yes                                  | Can use signup flows       | Can fill forms          | Human creates account        | Agent can use approved credentials | Yes                                                 |
| Scheduled background work         | Yes                                  | Yes                        | Limited browser context | No                           | No                                 | Yes                                                 |
| Per-service email isolation       | Possible by prompt                   | No                         | No                      | Yes                          | Credential isolation               | Required                                            |
| Per-service browser isolation     | No documented bot boundary           | Global browsing controls   | Browser profile         | No                           | Task-scoped grants                 | Required                                            |
| Household co-ownership            | Not documented                       | Not documented             | No                      | Family account features vary | 1Password Families shares vaults   | Core product                                        |
| Structured relationship history   | Chat and task history                | Chat and browsing history  | Browser history         | Address list                 | Credential audit                   | Core product                                        |
| Portable across agent providers   | No                                   | No                         | No                      | Address is service-specific  | Several integrations               | Core product                                        |
| One control to end a relationship | Manual sign-out and connector revoke | Clear all browser sessions | Manual account work     | Disable alias only           | Revoke credential access           | Account, inbox, session, schedule, and data request |
| Explains promises and obligations | Agent may summarize                  | Agent may summarize        | Agent may summarize     | No                           | No                                 | Stored product state                                |

## The gap worth building

The gap is not a better agent. It is a better object.

Current products organize autonomous work around:

- bots;
- chats;
- computers;
- tasks;
- credentials;
- email addresses.

Delegate should organize it around a **relationship**. One relationship might
be "our household and HelloFresh" or "Serg and this gym." It contains:

- the service and the people who own the relationship;
- the agent identity disclosed to the service;
- its dedicated inbox or alias;
- a browser context or task-scoped credential grant;
- permissions and spending limits;
- commitments made by the service and the agent;
- renewal, cancellation, return, and deletion terms;
- receipts and support threads;
- a chronological proof log;
- which agent may work on it now;
- one complete exit operation.

The agent that created the relationship is replaceable. The relationship
survives a move from Grok to ChatGPT, or from one household bot to another.

## How Delegate can be 10 percent better

Trying to make the underlying agent 10 percent more capable is a losing fight.
Delegate can make the consumer experience much better in five measurable ways.

### 1. Ten seconds to understand the current state

Grok presents task progress in conversations. Delegate presents one fixed card:

- `Active until September 14`
- `$74.20 per week`
- `May substitute items under $8`
- `Needs approval to renew`
- `Last action by Milo, 18 minutes ago`

The user should understand any relationship without reading a transcript.

### 2. One relationship never exposes another

Each relationship has a separate inbox, browser context, and permission grant.
A grocery task cannot read the travel inbox or reuse its session. This directly
improves on Grok's documented shared-computer boundary.

### 3. Change agents without starting over

The user can assign the same relationship to a different approved agent. The
new agent receives the rules and structured history, but only the access needed
for that relationship.

### 4. Real household control

Two people can own one relationship with different rights. Examples include:

- either person may adjust food preferences;
- both must approve a new paid plan;
- one person may hide private health information from the shared agent;
- either person may pause an order;
- both must approve permanent account deletion.

This is a product behavior, not a group chat.

### 5. One complete exit

"End relationship" should:

1. stop schedules and agent work;
2. cancel the service when authorized;
3. send or prepare a data deletion request;
4. revoke the browser or credential grant;
5. disable the service inbox;
6. preserve a local receipt of what happened.

Apple can disable an alias. Grok can sign out. 1Password can revoke access.
Delegate combines the consumer exit into one bounded process.

## Recommended product change

Keep this line:

> You own your representative.

Replace this line:

> Your representative owns your accounts.

With:

> **Your relationships survive every bot.**

The first version should not advertise universal account creation. It should
prove one service relationship with these properties:

1. A dedicated AgentMail inbox.
2. A dedicated Firecrawl browser context or login flow.
3. A structured agreement extracted by OpenAI.
4. Two owners with different Convex authorization rules.
5. Live state that updates from a real email event.
6. Reassignment from one named agent to another without exposing unrelated
   relationships.
7. One complete exit flow.

## Demo that Grok Bot cannot copy with one prompt

1. Serg creates a meal-service relationship. Delegate extracts price,
   renewal, cancellation, and substitution terms.
2. The service gets a dedicated agent inbox and isolated browser context.
3. Serg adds his partner. She can change preferences but cannot approve a paid
   renewal alone.
4. An email changes the delivery date. Both phones update at once.
5. The current agent is replaced. The new agent receives the relationship
   history and only that relationship's access.
6. Serg taps "End relationship." Delegate stops the schedule, requests
   cancellation, revokes access, disables the inbox, and produces a receipt.

Grok could perform each step if prompted and configured. It does not currently
document this as one safe, durable consumer object. That is enough room for a
hackathon product, but only if the interface and authorization model are the
main event.

## Kill criteria

Discard Delegate if the prototype cannot prove all of these:

- The relationship card is more useful than the original chat.
- Isolation is enforced by code, not agent instructions.
- A second person changes the authorization model, not only the conversation.
- Replacing an agent does not lose the relationship.
- Ending a relationship performs more than disabling an email alias.
- A judge can understand the difference from Grok Bot within 20 seconds.

Without these properties, Delegate is a narrow Grok Bot clone with a Convex
dashboard.
