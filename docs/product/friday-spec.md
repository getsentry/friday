# Friday product specification

Status: draft for the first working pilot

## Product promise

The product turns an informal group request in Slack into a confirmed real-world
event.

It supports two entry paths:

- A one-off request such as "Book dinner next Thursday for eight people under
  $1,200."
- A recurring program such as "We have a team activity budget every quarter."

The agent gathers missing constraints, researches current options, helps the
group decide, chooses the shortest viable booking route, requests approval for
binding actions, confirms the booking, and records what must happen next.

The event is not complete when the agent posts recommendations. It is complete
when the group has a confirmed place or activity, date, attendee plan, cost,
cancellation terms, and calendar artifact.

## First customer and product boundary

The first customer is the Toronto marketing team. The first real job is its
next quarterly activity.

The same event model can later support:

- ad hoc team dinners;
- client dinners;
- welcome and farewell events;
- social activities and offsites;
- events organized by a friend group or community channel.

The first release does not cover conferences, travel, catering logistics,
expense reconciliation, seating plans, or autonomous payment.

## Core product rule

Every non-terminal event has one explicit next action.

The next action records:

- who owns it: agent, organizer, team, vendor, or system;
- what must happen;
- when it is due;
- what evidence will close it.

This is the mechanism that stops a plan from disappearing inside a Slack
thread. The agent is accountable for advancing the event or naming the blocker.

## Inference and question policy

The agent acts with bounded uncertainty. It does not run a questionnaire before
it starts useful work.

For each constraint, it records one source:

- explicit in the current request;
- saved group or program default;
- learned from a prior event;
- working assumption;
- unknown.

A working assumption is visible, reversible, and safe enough for research. The
agent turns uncertainty into a search range when it can. For example, an
unspecified dinner time becomes a local dinner window instead of a blocking
question.

The agent asks a question only when the answer:

- is required to do any useful research;
- would split the search into materially different sets of candidates;
- concerns a dietary, accessibility, or safety requirement that cannot wait;
- is required before a binding action.

The agent delays a question until the answer matters. It may research broad
options first, then ask one focused question when the answer will change the
shortlist or booking.

The initial Slack response states what the agent understood and what it will do.
It does not request confirmation for every inference. A compact `Change details`
action lets the organizer correct assumptions. The booking approval shows the
exact venue, date, time, headcount, price, deposit, and cancellation terms.

Example:

> I will look for dinner on Thursday, September 3 for eight people in Toronto,
> targeting 6:30 to 8:30 p.m. and keeping the final total under CA$1,200. I will
> bring back options with live booking availability.

The agent can start research from that message. It does not need to ask for a
time window first.

## User experience

### One-off event

1. A person mentions `@friday` in a Slack channel.
2. The agent extracts the event intent and saves the Slack thread as the event
   home.
3. It fills safe gaps with working assumptions and asks only about a blocking
   unknown.
4. It researches current options and posts a comparable shortlist.
5. The team selects an option or runs a short vote.
6. The agent chooses the correct booking route: direct web booking, vendor
   email, or human handoff.
7. It asks the organizer to approve a deposit, cancellation term, or other
   binding action.
8. It posts the confirmation and calendar artifact to the original thread.

### Recurring program

1. The agent recognizes an explicit cadence and confirms it once.
2. It stores a program with the normal budget, planning lead time, location,
   and team defaults.
3. Convex schedules the next planning event.
4. The next event starts without another person remembering to ask.
5. The agent reuses stable preferences and asks only what changed.
6. Completion schedules the next occurrence.

### Slack behavior

Slack is the primary product interface. The bot uses:

- a thread for each event;
- Block Kit cards for options and status;
- buttons for selection and approval;
- a modal only when several constraints must be collected together;
- direct messages only for private organizer actions.

The bot reads messages in channels where it was invited. It does not search or
scan the whole workspace.

## Domain model

### Workspace

A Slack installation and its default operating rules.

Key fields:

- Slack team ID;
- workspace name and timezone;
- default currency;
- AgentMail inbox ID;
- Slack connector identity;
- retention policy.

### Channel

A group that plans events together.

Key fields:

- workspace ID;
- Slack channel ID;
- display name;
- default city and travel radius;
- aggregate preferences;
- organizer and approval rules.

### Event intent

The structured interpretation of the original Slack request.

Key fields:

- source message and thread ID;
- one-off or recurring classification;
- event type;
- date window;
- budget and currency;
- expected headcount;
- location;
- confidence and missing fields.

### Program

The reusable definition for a recurring event.

Key fields:

- channel ID;
- cadence;
- planning lead time;
- default constraint set;
- next planning time;
- active or paused status.

The first release needs quarterly cadence. A general recurrence editor can wait.

### Event

One occurrence that moves through the planning lifecycle.

Key fields:

- channel and optional program ID;
- Slack thread ID;
- phase;
- next actor, next action, and due time;
- selected candidate ID;
- expected event time;
- public share token hash;
- timestamps.

### Constraint set

The facts that determine which options are viable.

Key fields:

- required and preferred date windows;
- minimum and maximum headcount;
- total or per-person budget;
- location and travel limit;
- cuisines or activity types;
- aggregate dietary and accessibility needs;
- booking and cancellation policy;
- approval threshold.

Dietary and accessibility needs are stored as event-level requirements. The
first release does not record which person owns a sensitive requirement.

### Candidate

A researched venue or activity.

Key fields:

- event ID;
- name, type, address, and source URL;
- estimated total and currency;
- capacity and availability confidence;
- booking route;
- cancellation and deposit terms;
- source evidence and fetched time;
- viability and rejection reason.

### Booking route

The path from a selected candidate to confirmation.

Routes:

- `instant`: a booking platform or venue site exposes live availability and
  returns confirmation after submission;
- `inquiry`: the venue must confirm availability, price, or custom terms before
  booking;
- `handoff`: login, payment, CAPTCHA, unsupported site behavior, or policy
  requires a person to complete the action.

The booking platform is a provider, such as OpenTable, Resy, or a venue site.
It is not a vendor conversation. The agent can use Firecrawl Interact to
prepare an instant booking, then pause for approval before a binding submission.

### Decision

The group's selection process.

It can be an organizer choice, approval, plurality vote, or ranked vote. The
first release needs organizer choice and a simple Slack vote.

### Vendor conversation

An optional AgentMail thread for one event and candidate. It exists only when
the selected booking route is `inquiry` or a confirmed booking needs follow-up.

Key fields:

- event and candidate ID;
- AgentMail inbox and thread ID;
- participants;
- current status;
- reply deadline;
- hold expiry.

### Approval

Permission for a specific binding action.

Key fields:

- event ID;
- action type;
- immutable action summary or payload hash;
- requested and resolved timestamps;
- approver Slack user ID;
- approved, rejected, or expired status.

An approval applies only to the exact action shown to the person. A changed
price or cancellation term requires another approval.

### Booking

The final arrangement.

Key fields:

- event and candidate ID;
- booking route;
- vendor confirmation reference;
- final cost and currency;
- date and time;
- cancellation terms;
- calendar artifact;
- confirmed, cancelled, or completed status.

### Event log

An append-only record of transitions, tool calls, external messages, approvals,
and evidence. It drives the live web view and gives the organizer an audit trail.

## Lifecycle model

Use a small phase plus a separate next actor. Do not create a different status
for every type of waiting.

Core phases:

1. `intake`
2. `research`
3. `decision`
4. `approval`
5. `booking`
6. `confirmed`
7. `completed`
8. `cancelled`

`outreach` is an optional phase for the `inquiry` route. It is not part of an
`instant` booking.

After `decision`, the route branches:

- `instant`: `approval` -> `booking` -> `confirmed`;
- `inquiry`: `outreach` -> `approval` -> `booking` -> `confirmed`;
- `handoff`: `approval` -> human completion -> `confirmed`.

An inquiry can return to `decision` when the venue declines or changes a hard
constraint. A provider confirmation can move an instant booking directly from
`booking` to `confirmed`.

Next actors:

- `agent`
- `organizer`
- `team`
- `vendor`
- `system`
- `none`

Examples:

- `research + agent`: Firecrawl work is running.
- `decision + team`: a Slack vote is open.
- `outreach + vendor`: AgentMail is waiting for a reply.
- `approval + organizer`: a binding action is paused.
- `confirmed + system`: Convex will post the reminder or close the event.

The tool layer validates every transition. The model cannot write an arbitrary
phase or mark a booking confirmed without evidence.

## Agent loop

The eve root agent advances one Friday event at a time. It is not an
unrestricted assistant.

For each turn it:

1. loads the canonical event snapshot from Convex;
2. identifies the next missing fact or allowed action;
3. calls one typed tool;
4. writes the result and evidence to Convex;
5. stops when another actor owns the next action;
6. resumes from a Slack message, provider webhook, or scheduled trigger.

Store the decision, short explanation, inputs, and evidence. Do not store hidden
model reasoning.

## Agent tools

### Event state tools

- `create_event_from_slack`
- `load_event`
- `update_constraints`
- `set_next_action`
- `cancel_event`

### Research tools

- `search_candidates`
- `scrape_candidate`
- `save_candidates`
- `reject_candidate`

`search_candidates` fans out independent Firecrawl searches for relevant event
types and areas, then deduplicates the results. Parallel work belongs inside the
tool. The root agent receives typed candidates instead of coordinating many
free-form research transcripts.

### Slack tools

- `ask_blocking_question`
- `post_shortlist`
- `open_vote`
- `close_vote`
- `post_status`
- `post_confirmation`

### Vendor tools

These tools apply only to the `inquiry` route.

- `create_event_alias`
- `send_vendor_inquiry`
- `reply_to_vendor`
- `record_vendor_reply`

### Approval and booking tools

- `request_approval`
- `prepare_browser_booking`
- `record_booking_confirmation`
- `create_calendar_artifact`

`prepare_browser_booking` may fill a form, but it must pause before payment or a
binding submission unless an approval covers the exact action.

### Program tools

- `create_program`
- `schedule_next_event`
- `pause_program`
- `resume_program`

## Technology stack

### Slack and Vercel Connect

Slack is the primary interface. Vercel Connect owns Slack installation
credentials and webhook verification. The product uses an ordinary Slack bot,
threads, buttons, and modals.

### eve

eve runs the agent session, OpenAI model calls, typed tools, Slack channel, and
durable human approval waits. It receives one event trigger at a time and uses
Convex as the canonical record.

Official eve guidance supports native Slack channels, Vercel Connect, typed
tools, durable approval, and scheduled runs:
[Vercel eve](https://vercel.com/eve) and
[Slack agent starter](https://vercel.com/kb/guide/eve-slack-agent-starter).

### OpenAI through Vercel AI Gateway

An OpenAI model performs:

- intent and recurrence classification;
- missing-constraint detection;
- candidate comparison after deterministic filters;
- vendor reply interpretation;
- next-action selection within the allowed state machine.

Model output uses schemas. Budget arithmetic, permissions, deadlines, and state
transitions remain deterministic code.

### Convex

Convex owns:

- the domain records;
- event transitions and idempotency;
- provider webhook ingestion;
- realtime updates for the public event view;
- recurring program scheduling;
- the append-only event log.

Convex schedules the next recurring event. eve does not maintain a competing
recurrence record.

### Firecrawl

The Convex Firecrawl component handles search and scrape. It stores source
evidence and can stream durable crawl progress when needed. Every paid call goes
through an app-owned wrapper with workspace limits and idempotency.

Firecrawl Interact is a separate eve tool for booking sites that need a live
browser. It can prepare a booking and hand control to a person. The current
Convex component does not expose Interact.

Sources: [Firecrawl Convex component](https://github.com/firecrawl/firecrawl-convex)
and [Firecrawl Interact](https://www.firecrawl.dev/interact).

### AgentMail

Each workspace receives an AgentMail inbox. Each event uses a unique alias or
label so replies map to one event and candidate. The Convex component owns
durable outbound delivery, inbound webhook verification, message threads, and
reactive status. The agent invokes AgentMail only when a venue inquiry or
booking follow-up is necessary. Instant bookings do not create an email thread.

Source: [AgentMail Convex component](https://www.npmjs.com/package/@agentmail/convex).

### Vinext and ChatGPT Sites

The existing Vinext app provides the required public hackathon URL. It shows a
sanitized live event timeline, current options, decision, and confirmation.
Slack remains the real product interface.

### Calendar

The first release generates an ICS calendar file and posts it to Slack. A Google
Calendar or Microsoft 365 connection can follow after the core booking loop
works.

## Identity without Convex Auth v2

Convex Auth v2 is not required for the first product path.

Identity comes from:

- Slack workspace, channel, and user IDs verified by the eve Slack channel;
- Vercel Connect for Slack installation credentials;
- a signed server-to-server bridge between eve and Convex;
- provider signatures for AgentMail and Firecrawl webhooks;
- an unguessable read-only share token for the public event view.

The eve bridge signs each Convex request with an `EVE_SERVICE_SECRET`, timestamp,
request ID, and body digest. Convex rejects old timestamps and duplicate request
IDs, then calls internal mutations. Eve never calls an unprotected public
mutation with a workspace ID supplied by the model.

The public event view excludes Slack messages, email bodies, participant-level
preferences, approval payloads, and vendor contact details.

The existing Auth v2 playground can stay isolated while the product is built.
It can later protect a workspace administration page if the Slack identity is
not enough.

## Deterministic safety rules

- A model cannot change an event phase directly.
- A model cannot invent a confirmation. A booking needs a provider result,
  vendor message, or organizer-attested confirmation.
- A model cannot approve its own binding action.
- An approval expires when price, date, vendor, quantity, or cancellation terms
  change.
- Firecrawl facts include source URL and fetched time.
- Slack events, email webhooks, and scheduled triggers use idempotency keys.
- The agent never stores or sends payment card data.
- Vendor email is limited to candidates already attached to the event.
- Each workspace has research, email, and model spending limits.

## Proposed repository structure

```text
agent/
  agent.ts
  instructions.md
  channels/slack.ts
  tools/events/
  tools/research/
  tools/slack/
  tools/vendors/
  tools/booking/

convex/
  schema.ts
  workspaces.ts
  channels.ts
  programs.ts
  events.ts
  constraints.ts
  candidates.ts
  decisions.ts
  vendorConversations.ts
  approvals.ts
  bookings.ts
  eventLog.ts
  research.ts
  email.ts
  http.ts
  crons.ts

app/
  events/[shareToken]/page.tsx
```

## Hackathon release

The hackathon release proves one complete event and one recurrence.

### Required

- Install or connect the bot to one Slack workspace.
- Create a one-off or quarterly event from natural Slack text.
- Ask for missing constraints in the same thread.
- Research and store at least three sourced options.
- Let the organizer select an option or run a Slack vote.
- Demonstrate the inquiry route with a real AgentMail message and reply.
- Demonstrate or simulate the instant route with immediate provider
  confirmation.
- Require approval for a binding action.
- Record a confirmation and generate an ICS file.
- Show the lifecycle live on the public Vinext page.
- Schedule the next event for a recurring program.

### Explicitly later

- Autonomous payment;
- Google Calendar write access;
- broad workspace history access;
- general conference and travel planning;
- multi-workspace billing;
- Convex Auth v2 administration;
- Slack Marketplace submission.

## Build sequence

### Slice 1: event state machine

Replace the scaffold schema with the core event, constraint, candidate,
approval, booking, and event-log records. Implement deterministic transitions
and idempotency tests.

### Slice 2: eve and Slack

Add the eve agent, Slack channel, Vercel Connect, signed Convex bridge, event
creation, and one blocking-question interaction.

### Slice 3: Firecrawl shortlist

Mount the Firecrawl component, add typed search and scrape wrappers, fan out
research, persist evidence, and post three options.

### Slice 4: AgentMail inquiry

Configure a workspace inbox, mount the webhook, send one inquiry, map its reply
to the event, and advance the next action live.

### Slice 5: decision, approval, and confirmation

Add Slack selection, approval cards, booking evidence, ICS generation, and the
final report.

### Slice 6: recurring program and public demo

Create the quarterly program, schedule the next occurrence, and finish the
sanitized public event timeline for the three-minute demo.

## Acceptance criteria

The first pilot passes when:

1. A Slack message creates exactly one event even if Slack retries delivery.
2. The agent distinguishes a one-off dinner from a quarterly program.
3. Every candidate fits hard constraints or records why it does not.
4. Every external fact has a source URL and fetched time.
5. A real vendor email and reply appear in the event timeline.
6. No binding booking can proceed without the named organizer's approval.
7. A confirmed event produces one Slack report and one ICS file.
8. A recurring completion creates exactly one next scheduled event.
9. The public view reveals no private Slack or email content.
10. The complete path can be demonstrated in under three minutes.

## Current readiness

- Work Convex project and cloud development deployment are connected.
- Auth v2 has fresh work-deployment keys but is parked outside the MVP path.
- AgentMail component is installed and mounted. Work credentials still need to
  be configured.
- Firecrawl package and work credential are present. The component still needs
  typed env mapping and registration.
- eve, Vercel Connect, and Slack are not installed or configured yet.
- The product schema and agent tools have not been implemented.

The next implementation step is Slice 1, followed immediately by the smallest
Slack-to-Convex bridge in Slice 2.
