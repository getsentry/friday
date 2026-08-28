# Slack event operator: product and hackathon assessment

## Conclusion

This is worth building. The product is a Slack-native operator that turns an
informal group plan into a booked, confirmed event. It handles both one-off
requests and recurring commitments through the same event lifecycle.

The unit is a commitment found in conversation:

- "Book a team dinner next Thursday" creates one event.
- "We have an outing budget every quarter" creates a recurring program.
- "Plan something for the new hire's first week" creates an event with missing
  constraints that the agent must collect.

The agent decides what happens once, what repeats, what information is missing,
and what work remains before the event is complete.

> Tell the agent what the group wants to do. It carries the request through
> research, agreement, vendor coordination, booking, confirmation, and report.

The first customer is the Toronto marketing team. The same product can serve
sales teams arranging client dinners, People teams planning welcome events,
friends organizing an activity, and any group that currently coordinates plans
through chat.

This is a better hackathon bet than the escape-room concept because it solves a
problem the team has experienced twice, produces value without a public network,
and can remain useful after the submission. It is less novel at first glance.
Its ability to classify a request as one-off or recurring must be visible in the
product and demo. The recurring case gives it memory and initiative. It does not
define the whole product.

## The job it owns

The agent owns any supported event from informal request to completion:

1. A person adds it to a Slack channel.
2. The bot asks for the team's location, normal headcount, budget rules,
   dietary needs, accessibility needs, and approval owner.
3. It classifies the request as one-off or recurring. For a recurrence such as
   "we get $1,200 each quarter," it saves the schedule and budget window.
4. It starts a one-off event immediately or wakes before the next recurring
   planning deadline.
5. It asks only for information that changed, such as the date range or guest
   count.
6. It researches complete options with current prices, menus, travel time,
   availability, deposit terms, and cancellation rules.
7. It gives the team a short, comparable set of plans in Slack.
8. It runs a vote or accepts a decision from the event owner.
9. It contacts the venue, reconciles replies, and requests approval for any
   deposit or binding term.
10. It confirms the reservation, creates the calendar event, posts the final
    report, and records the result for next quarter.

The event is not complete when the bot posts recommendations. It is complete
when the team has a confirmed place, date, attendee list, calendar invitation,
cost, cancellation rule, and next planning date.

## Product identity

The product should attach to a Slack workspace first, not to one employee.

- A workspace administrator installs the app through Slack OAuth.
- Each channel where the bot is invited becomes a team with its own preferences
  and recurring commitments.
- Slack user IDs identify participants and approvers inside Slack.
- A separate account is not required for ordinary team members.
- The eve Slack channel verifies the workspace, channel, and Slack user.
- Auth v2 can later protect a web administration page if Slack identity is not
  enough.

The bot should not scan the full workspace to infer hidden obligations. Slack's
Marketplace rules discourage broad history and search access for AI apps. The
bot can read the channel where the team invited it, recognize explicit phrases
such as "quarterly budget," and confirm the recurrence before saving it. Slack
documents that `channels:history` applies to public channels where the app has
been added, while `search:read` and broad user-history scopes are not suitable
for Marketplace apps. See Slack's
[permission documentation](https://api.slack.com/scopes/channels%3Ahistory) and
[Marketplace guidelines](https://api.slack.com/docs/slack-apps-guidelines).

## AgentMail identity

AgentMail should belong to the team agent, not to an employee.

- Each Slack workspace receives a stable agent inbox.
- Each event receives a unique alias or reply address.
- Venue requests, replies, proposals, confirmations, and cancellations stay in
  one email thread.
- Convex maps every message to the event that produced it.
- The event owner can inspect the complete correspondence before approving a
  commitment.

This gives the agent a durable identity with vendors and keeps venue mail out of
personal inboxes. AgentMail supports inboxes, threads, attachments, webhooks,
multi-tenancy, and programmatic sending and receiving. See the
[AgentMail documentation](https://docs.agentmail.to/welcome).

## What eve does

Vercel's eve is a good agent runtime for this product. It has a native Slack
channel, durable execution, schedules, connections, human approval, and
subagents. See [Vercel's eve overview](https://vercel.com/eve) and
[Slack starter](https://vercel.com/kb/guide/eve-slack-agent-starter).

The boundary between eve and Convex must stay clear:

- eve interprets Slack requests, chooses tools, waits for people, delegates
  research, and resumes long-running work;
- Convex is the shared product record for workspaces, teams, budgets, events,
  candidates, votes, vendor threads, approvals, and state transitions.

Do not split ownership of event state between eve's files and Convex. An eve
run can stop and resume, but Convex must remain the source that the Slack UI,
web app, email webhooks, and schedules agree on.

## Why each hackathon sponsor matters

### Convex

Convex stores the event state machine and streams it to Slack and the public web
demo. Candidate research can arrive in parallel. Team votes update the ranking
live. AgentMail webhooks change venue status immediately. Scheduled functions
find budget windows that need planning and start the next event.

### OpenAI

The model converts loose Slack discussion into explicit constraints, plans the
next missing action, compares options with evidence, reconciles conflicting
venue replies, and decides when a person must approve. It should not spend most
of its work writing prose.

### Firecrawl

Firecrawl finds current activities and venues, then extracts structured prices,
menus, capacity, policies, location, and booking paths. Its Agent API supports
open-ended structured research, including restaurant data. Its Interact API can
run a live browser, keep an authenticated profile, and hand control to a person.
See [Firecrawl Agent](https://www.firecrawl.dev/agent) and
[Firecrawl Interact](https://www.firecrawl.dev/interact).

### AgentMail

The team agent contacts venues, receives replies and attachments, asks follow-up
questions, and records confirmations. For group dining and activities that need
a proposal, email is often the actual booking protocol. Removing AgentMail would
return the work to a human inbox.

### Identity

The first release uses verified Slack workspace, channel, and user IDs. Auth v2
is parked outside the product path and can return for a later administration
page.

## What Reserved tells us

Reserved is evidence that another builder saw demand for Slack-based venue
coordination. Its Marketplace listing claims venue recommendations, budget and
group-size filtering, email outreach, proposal comparison, and booking support.
The linked `usereserved.com` site currently fails to load, and the listing also
contains a misspelled installation domain. We have not verified that the app can
still install or complete an event. The listing is market evidence, not proof of
an active competitor. See its
[Slack Marketplace listing](https://slack.com/marketplace/A098C3G9PGV-reserved).

The stated workflow begins with `/create-event` and focuses on venues. Our
product begins with natural conversation, supports both ad hoc and recurring
events, and owns the whole event lifecycle.

Our product should own the layer before and after that workflow:

| Reserved's stated workflow           | Slack event operator                                                                         |
| ------------------------------------ | -------------------------------------------------------------------------------------------- |
| A person runs `/create-event`        | The agent turns a Slack request into a one-off event or recurring program                    |
| Finds restaurants and private dining | Plans restaurants, activities, team events, and client events                                |
| Organizes outreach and proposals     | Drives the event through constraints, decision, approval, confirmation, calendar, and report |
| Event-specific constraints           | Persistent team memory, budget policy, and learned preferences                               |
| Venue booking workflow               | Event operator that can use web booking, vendor email, or human handoff                      |

That difference is meaningful only if both entry paths use the same product.
The bot must complete an ad hoc dinner without setup ceremony and later wake
itself for a recurring event without another command.

## Booking and payment boundary

The first release should not store payment credentials or make an irreversible
purchase without approval.

For venues that accept email reservations, the agent can obtain a written hold
or confirmation through AgentMail. For an online booking form, Firecrawl
Interact can prepare the reservation and hand the live session to the approved
person for the final action. The agent can also send a deposit link to the
budget owner.

Slack's current Marketplace rules list apps that enable financial transactions
inside Slack as unsuitable. Payments should therefore stay on a secure external
checkout page even if Slack contains the approval step. The same rules reserve
Slack's special Agents and Assistants view for selected partners. The first
version should use an ordinary bot, threads, buttons, and modals. See Slack's
[Marketplace guidelines](https://api.slack.com/docs/slack-apps-guidelines).

A future payment version would need corporate card controls, spending limits,
tax and currency handling, refunds, cancellation policy, receipts, and audit
logs. That work should not delay the hackathon version.

## The three-minute demo

1. Add the bot to `#toronto-marketing`.
2. Tell it: "We have $1,200 each quarter for a team activity. There are eight of
   us. Keep it in Toronto. Get approval before any deposit."
3. Show Convex save the recurring budget and schedule the next planning window.
4. Trigger the scheduled wake for the demo. The bot posts that the quarter ends
   soon and asks one missing question.
5. Firecrawl research lanes return three complete plans. Candidate cards appear
   live with price, travel time, evidence, and cancellation terms.
6. Team members vote in Slack. The ranking changes in the web view.
7. The agent emails the selected venue from its own AgentMail address.
8. A real reply reaches the inbox and changes the event to `hold available`.
9. The owner approves. The bot posts the confirmation report and the date when
   it will start the next quarter's event.

The final screen should say:

> The team decided once. The agent remembered, researched, coordinated, and
> closed the reservation.

## Hackathon assessment

| Criterion                | Assessment                                                                                                                        |
| ------------------------ | --------------------------------------------------------------------------------------------------------------------------------- |
| Immediate usefulness     | Very strong. The intended team has already lost time and nearly lost budget to this problem.                                      |
| One-workspace value      | Strong. It needs no marketplace network or vendor participation beyond normal websites and email.                                 |
| Creativity               | Medium as a booking bot. Stronger as the owner of recurring team rituals and expiring budgets.                                    |
| Convex depth             | Strong if the event is a live shared state machine with schedules, votes, webhooks, and approvals.                                |
| Sponsor depth            | Strong if Firecrawl research and AgentMail replies change the event. Weak if they only produce recommendations and notifications. |
| Three-minute demo        | Strong. Slack, live candidate research, a real email reply, and a completed reservation create visible state changes.             |
| Social proof             | Medium. The story is practical rather than strange, but team leads and People teams can recognize the pain quickly.               |
| Life after the hackathon | Very strong. The Toronto marketing team can use the first installation.                                                           |

Overall assessment: **build it**, with one condition. The product must begin
with a group request and end with a confirmed event. It must also recognize when
the request creates a recurring responsibility. A Slack command that returns
restaurant recommendations is useful, but it does not capture the proposed
scope.

## First release

The smallest credible release is one Toronto team, quarterly or one-off events,
restaurant and activity research, a Slack vote, AgentMail venue outreach, one
approval gate, a final confirmation report, and the next scheduled planning
date.

Do not add payments, expense management, travel, seating charts, catering,
vendor contracts, or general event planning yet. Prove that the bot remembers
and closes one real outing first.
