# Consumer agent opportunities beyond a general-purpose bot

## Conclusion

Do not build a consumer concierge that researches, emails, schedules, and
returns a plan. Grok Bot and ChatGPT Agent already make this a platform
capability. A stronger All Gas entry uses agents as hidden machinery inside a
product that creates a durable human asset: shared taste, a household protocol,
a record of what matters, or a group decision that no individual agent can own.

The best initial direction is **Common Ground**: a private, two-to-five-person
product for turning conflicting preferences into small shared experiences and
durable group taste. It is not a trip planner. It is a ritual for groups that
want to keep doing things together without one person carrying the invisible
work.

## What the general agents already cover

Grok Bot is explicitly positioned as an always-on team of agents with its own
computer. It can work across signed-in apps, finish end-to-end jobs, remember
how work is done, run routines, coordinate multiple agents, and return only for
approval. [xAI's announcement](https://x.ai/news/introducing-grok-bot) also
describes group chats, bot-to-bot handoffs, and proactive follow-up.

ChatGPT Agent combines browser action, research, a terminal, APIs, and
connectors. OpenAI lists personal examples that include planning and booking
travel, planning dinner parties, and finding specialists and appointments.
[OpenAI's Agent announcement](https://openai.com/index/introducing-chatgpt-agent/)
also states that it can schedule completed tasks to recur. ChatGPT Tasks can
run later while the user is offline, and notify the user when work is ready.
[OpenAI's Tasks documentation](https://help.openai.com/en/articles/10291617-tasks-inchatgpt)
Pulse extends this with proactive research that uses memory, past chats,
feedback, and connected apps. [OpenAI's Pulse announcement](https://openai.com/index/introducing-chatgpt-pulse/)

ChatGPT apps can use MCP and present interactive interfaces inside ChatGPT.
[OpenAI's Apps SDK announcement](https://openai.com/index/introducing-apps-in-chatgpt/)
and [Apps help documentation](https://help.openai.com/en/articles/11487775-connectors-in)
describe apps that search, sync data, and take actions in connected services.

**Implication:** none of these are a product moat on their own:

- “It researches the web.”
- “It has memory.”
- “It keeps working while you are away.”
- “It contacts a business and waits for a reply.”
- “It makes a plan and asks for approval.”
- “It has a polished chat interface.”
- “Several agents cooperate.”

Those are useful implementation primitives. The product must own the
interpretation, interface contract, data shape, and recurring reason to return.

## The useful boundary

| General-agent capability       | Product-specific thing worth building                                                                             |
| ------------------------------ | ----------------------------------------------------------------------------------------------------------------- |
| Browse and act across tools    | A source-of-truth object that survives a task: a shared taste map, household agreement, or personal history.      |
| Remember a user                | Consent-aware memory across people, where each person controls what becomes shared.                               |
| Send email and receive replies | A relationship with a real-world domain: a request, a promise, proof, a deadline, and a visible state transition. |
| Return a recommendation        | A repeatable ritual that changes future choices through feedback and group history.                               |
| Work asynchronously            | A calm, legible state model that explains what changed, who needs to decide, and why.                             |
| Generate a UI                  | A stable interaction language designed for one emotional task, rather than a generic chat transcript.             |

This is a meaningful distinction. A cloud agent can perform a one-off task for
one person. It cannot become the trusted shared memory of a group unless the
product explicitly models membership, privacy, disagreement, history, and the
rules for resolving them.

## Strong whitespace patterns

### 1. Private inputs, shared outcome

The hard consumer problem is often not discovery. It is that people cannot say
what they want, do not want to disappoint someone, or do not want to negotiate
in a group chat. A product can let people give private answers, then reveal
only the overlap, trade-offs, and next decision.

This is a stronger interaction than “ask an AI to plan a group event.” It owns
the social protocol: who can see which preference, when a disagreement becomes
visible, and how the group moves forward without a coordinator.

**Possible products:**

- **Common Ground** — recurring things to do with a partner, family, or friend
  group. It learns each person’s private constraints, gives one small shared
  option, and keeps a living group taste map.
- **The House Meeting** — a household makes decisions about purchases, chores,
  guests, and plans through short private check-ins instead of one overloaded
  coordinator.
- **A Better Yes** — couples turn big life choices into a sequence of reversible
  experiments, not a single terrifying verdict.

**Why the sponsors fit:** Firecrawl finds the current local facts. AgentMail
asks only the questions that public pages cannot answer. OpenAI finds common
ground and writes neutral options. Convex is the real product: membership,
private answers, shared projections, approval states, and live updates.

**Three-minute demo:** three people join a group. Each marks private hard
constraints. A previously invisible common option appears. The product asks a
venue one material question, receives a reply, and changes the shared option
from “promising” to “ready.”

### 2. A personal artifact, not an answer

General agents are optimized to finish a request. A consumer product can be
about building a thing the person values over months: a living record of taste,
care, ownership, identity, or family history. The agent supplies research and
automation, but the asset is why the product remains useful.

**Possible products:**

- **Proof of Taste** — a private “why we loved it / why we did not” collection
  for places, objects, food, and experiences. It uses a few very small post-use
  prompts. Later, it can make recommendations that are grounded in a person’s
  own language and history, not generic preference labels.
- **The Good Life Archive** — a lightweight memory of the people, rituals, and
  places that make a user feel like themselves. It suggests a next small act of
  care, not a task list.
- **Owned** — a home and possessions record that learns which things are worth
  maintaining, repairing, sharing, or letting go. It stores manuals, repair
  history, promises, and the story of each object.

**Why this is not merely “AI memory”:** the user owns an inspectable and
editable artifact with a clear vocabulary. The product earns trust by showing
the evidence that shaped a suggestion and by making revision easy.

**Sponsor fit:** AgentMail receives receipts, warranties, confirmations, and
service replies. Firecrawl turns official pages and manuals into structured
evidence. OpenAI extracts meaning and proposes the smallest useful next step.
Convex makes the archive live, private, and durable.

### 3. Trustworthy change detection for a real-world promise

People do not need another status dashboard. They need to know whether a
promise has changed, what evidence supports that change, and what action is
needed. This is especially valuable when the online world is incomplete and
the actual answer arrives by email.

**Possible products:**

- **Kept** — a calm tracker for commitments people rely on: repair quotes,
  waitlists, service requests, bookings, school applications, and warranties.
  It presents only three states: _they said yes_, _they need something_, or
  _this slipped_.
- **What Changed?** — monitors a small set of user-chosen policies or local
  services, showing a plain-language diff with source evidence and an
  “affects me” explanation.
- **Receipt to Resolution** — turns a receipt or confirmation into a bounded
  outcome: what was promised, the deadline, the evidence needed, and a reply
  thread. It focuses on the emotional relief of certainty, not drafting a
  support email.

This has a clean moat if it adopts a narrow vertical and a reliable internal
state model. “Track whether my child-care waitlist actually moved” is stronger
than “let an agent email any company.”

**Sponsor fit:** Firecrawl reads policy pages and detects changes; AgentMail is
the proof channel; OpenAI reconciles public policy with private correspondence;
Convex models deadlines, claims, sources, and updates in real time.

### 4. Rehearsal before commitment

Many consumer choices are difficult because users cannot see the lived result.
A product can turn a purchase, routine, or life change into a reversible
rehearsal with a clear decision point. The unique value is not researching the
options. It is producing a safe, human-sized experiment.

**Possible products:**

- **Try It On** — before a person commits to a gym, hobby, neighbourhood,
  co-living arrangement, or family habit, it creates a two-week trial plan,
  confirms practical details, and captures how the experience felt.
- **Saturday Test** — families test a different rhythm for one weekend. It
  converts an aspiration (“less rushed mornings”) into a small program and a
  retrospective, then remembers what worked.
- **Before You Move** — not a relocation search tool; a structured rehearsal of
  a neighbourhood through actual commute, third places, services, and
  personally important rituals.

This approach is defensible because the product becomes a library of completed
experiments and self-knowledge. A generic agent can plan an experiment, but it
does not provide the designed feedback loop or the user’s longitudinal record.

### 5. Generative UI with a fixed grammar, not chat

Interactive apps inside ChatGPT show that generative UI is becoming a platform
feature. The response is not to make a more decorative chat UI. The response is
to give the product a compact grammar that users learn and trust.

For this hackathon, use a small number of durable cards:

- **Signal:** a new fact and its source.
- **Question:** the one decision only a human can make.
- **Option:** a complete, comparable path.
- **Promise:** a real-world commitment with evidence and a deadline.
- **Memory:** a user- or group-confirmed preference that can be edited.

The agent may create the content inside these cards, but never invent new
interaction modes. This keeps the experience calmer than a bot transcript and
makes live Convex updates feel like product behavior rather than tool logs.

## Direction assessment

| Direction             | Product shape                                              | Why it could be special                                    | Risk                                                    | Hackathon fit                                                              |
| --------------------- | ---------------------------------------------------------- | ---------------------------------------------------------- | ------------------------------------------------------- | -------------------------------------------------------------------------- |
| **Common Ground**     | Multi-person ritual for choosing and doing things together | Privacy-aware group taste and a visible agreement protocol | Must avoid becoming “group trip planner”                | Excellent: live multi-user Convex state, research, real email confirmation |
| **Kept**              | Promise and waiting tracker for one narrow life domain     | Anxiety reduction through evidence and clear state         | Needs a sharply chosen first domain                     | Excellent: email is core, not attached                                     |
| **Proof of Taste**    | Personal taste record with source-backed suggestions       | Durable user-owned artifact and distinct visual identity   | AgentMail use can feel weak without receipts or invites | Good if the initial capture loop is strong                                 |
| **Try It On**         | Rehearsal and reflection for life choices                  | A new behavior, not an answer                              | Can be too abstract without a concrete first category   | Good with official research and provider contact                           |
| **The House Meeting** | Shared household agreements                                | Strong recurring ritual and social protocol                | Risk of feeling like a chores app                       | Good if it uses real purchases/services instead of generic tasks           |

## Recommended shape: Common Ground

The narrow promise is:

> **Make it easier to keep doing meaningful things together.**

The first use case should be **weekly plans for a pair or small group**, but
the product is not a planning assistant. It learns the group through quick,
private reactions and turns that history into one low-friction invitation.

An example run:

1. Maya says privately: “not a loud bar; I have energy for one substantial
   thing.”
2. Jules says privately: “I want novelty, but not a long drive.”
3. Common Ground offers an unexpected local workshop with an optional meal.
   It explains the overlap without exposing either person’s raw answer.
4. Firecrawl verifies the organizer’s details and schedule.
5. AgentMail asks whether two spots remain for the selected time.
6. The reply changes the card to **Ready to say yes**.
7. Afterward, each person answers one small prompt. The group taste map becomes
   more useful next time.

The user experience is a feed of invitations, not a request box. The core
ritual is “one good shared thing this week,” with a single tap to accept,
defer, or explain why it did not fit. That recurrent, consent-aware group
memory is the product surface a general agent does not automatically own.

## Build constraints for a credible first version

The Convex All Gas event asks for a new full-stack app where Convex runs the
app, Firecrawl supplies data, and AgentMail supplies an inbox.
[The hackathon page](https://www.convex.dev/hackathons/all-gas) describes this
directly. Keep the first demo deliberately bounded:

1. Passkey sign-in and a two-person group.
2. Three private preference prompts with a clear sharing rule.
3. Firecrawl search and scrape of a small, curated local category.
4. OpenAI extraction into the fixed option-card grammar.
5. AgentMail sends one availability question and ingests a prepared or real
   response.
6. Convex streams the result to both people, with a clean approval transition.

This demonstrates depth without claiming that the app can autonomously handle
the whole of someone’s life. It also leaves room for a rich public build log:
the privacy model, source provenance, state transitions, and failure handling
are all concrete engineering work.

## Sources

- [xAI: Introducing Grok Bot](https://x.ai/news/introducing-grok-bot)
- [xAI: Grok Bot overview](https://docs.x.ai/grok-bot/overview)
- [xAI: Grok Bot getting started](https://docs.x.ai/grok-bot/get-started)
- [OpenAI: Introducing ChatGPT Agent](https://openai.com/index/introducing-chatgpt-agent/)
- [OpenAI Help: Tasks in ChatGPT](https://help.openai.com/en/articles/10291617-tasks-inchatgpt)
- [OpenAI: Introducing ChatGPT Pulse](https://openai.com/index/introducing-chatgpt-pulse/)
- [OpenAI: Introducing apps in ChatGPT](https://openai.com/index/introducing-apps-in-chatgpt/)
- [OpenAI Help: Apps in ChatGPT](https://help.openai.com/en/articles/11487775-connectors-in)
- [Convex: All Gas Hackathon](https://www.convex.dev/hackathons/all-gas)
