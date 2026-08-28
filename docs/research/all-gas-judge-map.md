# All Gas Judge Map

## Conclusion

The safest way to lose this hackathon is to build a competent AI dashboard.
The strongest judging target is a consumer product with one visible, surprising
behavior that could not exist without all four systems:

- the live web changes the product;
- an independent agent has an email identity and continues work outside the app;
- several actions update one shared state in real time;
- OpenAI makes a material decision, not a summary;
- the result is useful to one person and easy to show to another.

The judges are not one audience. They form four overlapping audiences:

1. **Product and community:** Is the idea legible, useful this week, and worth
   sharing?
2. **Convex engineering:** Is the system genuinely reactive, stateful, and
   technically deep?
3. **Applied AI:** Does the model complete a real job with reliable tools and
   clear human control?
4. **Sponsor primitives:** Does Firecrawl give the agent current eyes on the
   web, and does AgentMail give it a durable identity and conversation loop?

A winning concept must satisfy all four in one short demonstration. We should
not optimize for a private interpretation of one judge's taste.

## What The Rubric Actually Rewards

The [official All Gas page](https://www.convex.dev/hackathons/all-gas) is unusually
direct. It asks for an everyday app, says copycats and developer tools score
low, requires real use of the full sponsor stack, counts social engagement, and
asks for a video under three minutes with more clicking than talking.

That produces five hard constraints:

| Constraint                           | Product consequence                                                                         |
| ------------------------------------ | ------------------------------------------------------------------------------------------- |
| A real person would use it this week | The first useful result cannot depend on a network, a long training period, or rare events. |
| Copycats score low                   | A familiar product plus an AI classifier is weak, even if well built.                       |
| Convex depth matters                 | Live state must be product behavior, not a hidden implementation detail.                    |
| Every sponsor must do real work      | Removing any sponsor should break the core loop.                                            |
| Social engagement counts             | The product needs a result, interaction, or premise that people can share in one post.      |

Past Convex results reinforce this. Judges called Quizzex “clever, multiplayer,
fun,” selected LaunchPie because it looked like a real startup and used Convex
deeply, selected Fireview for unusually complex Convex use, and separately
rewarded DirectReach after it earned more than 200,000 impressions and 2,000
engagements. See the [2024 winter winners](https://stack.convex.dev/hacakthon-winners-winter-2024)
and [2024 fall winners](https://stack.convex.dev/hackathon-winners-fall-2024).

**Inference:** quality and novelty are not enough. The judges have evidence of
rewarding three distinct strengths: product viability, technical depth, and a
socially legible hook. The overall winner should combine them.

## Judge Signals

### Jamie Turner: Visible Product Truth, Trust, And A Real Point Of View

Jamie Turner has said that video is Convex's primary way to introduce ideas and
test whether people get excited. He treats genuine user love and word of mouth
as stronger signals than conventional marketing metrics. He also talks about
being worthy of trust, stating tradeoffs clearly, and making first-principles
decisions. Sources: [Open Source CEO interview](https://www.opensourceceo.com/p/jamie-turner-interview),
[Frontlines interview](https://www.frontlines.io/how-convex-saves-developers-3x-time-by-replacing-databases-apis-and-servers/),
and Convex's candid [Why Convex Sucks For Now](https://www.convex.dev/podcasts/databased/why-convex-sucks-for-now).

**Likely positive signal:** a demo that proves its claim on screen, a product
with an opinion and a real tradeoff, clear provenance, and behavior users would
describe to friends.

**Likely negative signal:** pitch language hiding an ordinary workflow, a magic
black box, or a claim that the product can do everything.

### Wayne Sutton: Product Potential, Community, And A Clear Story

Wayne runs Convex community and startup programs and has written the company's
winner retrospectives. Those posts praise LaunchPie as a credible startup,
Relio for a large market plus real-time collaboration, Fireview for technical
depth, and DirectReach for measurable distribution. Sources: [Wayne's author
page](https://stack.convex.dev/author/wayne-sutton), [LaunchPie retrospective](https://stack.convex.dev/launchpie-hackathon-winner),
and [fall winners](https://stack.convex.dev/hackathon-winners-fall-2024).

**Likely positive signal:** a one-sentence product story, an obvious first user,
a credible path beyond the demo, and proof that people outside the team care.

### Shawn Erquhart, Michael Cann, And Nicolas Ettlin: Real Systems With

### Consumer-Grade Behavior

Shawn's Convex work covers live external data, scheduled jobs, integrations,
and starter applications. Michael publishes experiments with long-running AI
work, workflows, work pools, real-time interfaces, home software, voice
shopping, and interactive experiences. Nicolas built consumer transit and game
software before working on Convex tooling, and contributed to AI Town, a live
agent simulation that became the top trending GitHub repository. Sources:
[Shawn's author page](https://stack.convex.dev/author/shawn-erquhart),
[Michael's Convex portfolio](https://mikecann.blog/posts/mikes-convex-portfolio),
[Nicolas's projects](https://nicolas.ettlin.dev/en), and [AI Town v2](https://stack.convex.dev/ai-town-v2).

**Likely positive signal:** concurrent work, durable workflows, scheduled or
external events, and state transitions that stream into a polished interface.
The implementation should survive retries and delayed replies. The demo should
make the system's state easy to understand without exposing infrastructure.

### The OpenAI Judges: Applied Work, Agency, And Shipped Product

Moustafa Elhadary works on ChatGPT and Codex and publicly amplifies small,
concrete products that people can now build quickly. Ansh Gupta works with
startups in Applied AI and emphasizes technical depth, high agency, and owning
work end to end. Apoorv Jha describes an interest in beautiful and innovative
technology with human benefit. Cole Lin is a Member of Technical Staff. Public
material about Apoorv and Cole is limited, so a more precise taste profile
would be speculation. Sources: [official judge list](https://www.convex.dev/hackathons/all-gas),
[Moustafa's build post](https://www.linkedin.com/posts/moustafaelhadary_you-can-just-build-things-activity-7465432852126621697-PL67),
[Ansh's profile and posts](https://www.linkedin.com/in/ansh-gupta-dartmouth),
and [Apoorv's profile](https://www.linkedin.com/in/apoorvjha).

The stronger evidence comes from the role itself and the event rubric: the
model must do real work. A classification call followed by a generated paragraph
will look thin beside agents that plan, use tools, recover from uncertainty,
and complete a job.

**Likely positive signal:** OpenAI makes a consequential judgment inside a
bounded loop, can explain its evidence, and knows when to ask the user. The app
shows the completed outcome, not a transcript of model activity.

### Max Kelly And Firecrawl: Give The Agent A Live World, Not A Document

Max Kelly describes his work as building agentic products and AI systems for
specialized industries. Firecrawl's current product direction is more revealing:
search finds fresh sources, Agent discovers data without predetermined URLs,
Interact keeps an authenticated browser session alive, and parallel agents
stream structured results as they finish. Sources: [Max's profile](https://www.linkedin.com/in/mxkelly),
[Firecrawl Agent](https://www.firecrawl.dev/agent), [Firecrawl 101](https://www.firecrawl.dev/blog/firecrawl-101),
and [Parallel Agents](https://www.firecrawl.dev/blog/introducing-parallel-agents).

**Likely positive signal:** the product responds to current, messy, distributed
web information; searches or interacts in parallel; cites what it found; and
changes as the outside world changes.

**Likely negative signal:** scraping one known page once, then asking OpenAI to
summarize it.

### Haakam Aujla, Binoy Perera, And Harry Du: Email As Agent Identity

This is the most important correction to our earlier ideas. AgentMail does not
position itself as better newsletter plumbing. Haakam describes email as an
agent's identity, a stateful system of record, a trust layer, and the paper trail
of internet work. He highlights agents creating accounts, maintaining many
concurrent relationships, negotiating, receiving confirmations, and using inbox
events as a reward signal for long-horizon tasks. Binoy writes about dedicated
inboxes for each agent, persistent two-way threads, authentication, audit trails,
and multi-threaded coordination. Harry ships the infrastructure that lets those
inboxes scale without a human email account. Sources: [Haakam's General Catalyst
interview](https://www.generalcatalyst.com/stories/your-agent-has-mail),
[Why AI Agents Need Email](https://www.agentmail.to/blog/why-ai-agents-need-email),
[How to give a coding agent an inbox](https://www.agentmail.to/blog/give-your-coding-agent-an-email-inbox),
and [We Do Not Build for Humans](https://www.agentmail.to/blog/we-do-not-build-for-humans).

**Likely positive signal:** an agent has its own named address, uses it to enter
or sustain a real relationship, receives consequential replies, and changes its
next action. The user can inspect the audit trail and intervene.

**Likely negative signal:** the product forwards the user's email, sends a
digest, or treats AgentMail as a notification API.

### Simon Lefort: Practical Impact And Operational Visibility

Simon works on the platform at ClarityCare AI. His public projects include a
consumer app that extracts surprising personal statistics from a Discord data
export. In healthcare hackathon comments, he stresses integrating different
viewpoints, visibility, and patient priority. Sources: [Simon's profile](https://www.linkedin.com/in/simon-lefort)
and [ClarityCare's hackathon recap](https://claritycare.ai/blog/hcaa-ai-hackathon-2026).

**Likely positive signal:** a product that converts complex background work
into a clear, safe interface with visible evidence and user priority.

## The Combined Excitement Profile

The overlap is narrower than “good AI app.” The strongest concept would have
these properties:

1. **A provocative premise:** the one-line description makes a person react
   before they know the implementation.
2. **A complete one-user loop:** one person receives value on day one without
   waiting for friends, businesses, or a large network.
3. **A live reveal:** several agents or external actors work at once, and the UI
   changes in front of the viewer.
4. **An agent with standing:** it has its own name, inbox, history, permissions,
   and relationships. It is not a function call wearing an avatar.
5. **The open web as environment:** Firecrawl finds and interacts with fresh,
   fragmented information. It does not only import content.
6. **A consequential model decision:** OpenAI chooses, negotiates, verifies,
   reconciles, or escalates. It does not only categorize or summarize.
7. **A durable state machine:** Convex owns identities, jobs, threads, evidence,
   approvals, and live transitions.
8. **Trust by construction:** every autonomous action has provenance, a limit,
   and a visible way for the user to correct it.
9. **A shareable artifact:** the outcome can become a screenshot, replay, score,
   challenge, or invitation without exposing private data.

## What This Rules Out

- A smart RSS reader or email firewall. Useful, but AgentMail is only an intake
  pipe and the viral object is weak.
- A generic personal concierge. It competes with general agents on their own
  surface and has no distinct product grammar.
- A local change feed. It depends on irregular events and mostly uses
  Firecrawl as a monitor.
- An agent that emails businesses for answers. That is a capability, not a
  self-perpetuating consumer product.
- A collaborative planner that needs other people before it becomes good.
- A dashboard showing agents working. Visible machinery is not the same as a
  consumer experience.

## A Better Ideation Brief

The next round should begin from this question:

> What daily consumer product becomes possible when a person can create a
> trusted digital representative with its own identity, let it maintain many
> relationships across the live web, and watch the consequences resolve in
> real time?

Then reject every concept unless all answers are yes:

- Would one user use it this week?
- Is the first result available in minutes?
- Does the agent's inbox contain evidence of completed work, not subscriptions?
- Does Firecrawl encounter information the app could not know in advance?
- Does Convex make a live, multi-actor state understandable?
- Does OpenAI take a bounded action with a meaningful chance of being wrong?
- Can the product explain and correct that action?
- Is there a 10-second clip or single image people would repost?
- Would removing any sponsor destroy the central experience?

This is the judge-shaped target. It does not yet pick the product. It gives us a
much stricter filter, which is what the previous ideas lacked.
