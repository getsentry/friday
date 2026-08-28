# Delegate

## The pitch

**Stop making accounts. Your agent has one.**

Delegate is a consumer identity for the agent that represents you online. It
has its own email address, authenticated browser profiles, memory, and rules.
It can create accounts, receive verification messages, maintain subscriptions,
research choices, and complete background work. You see decisions and results,
not inboxes, tabs, or login screens.

The controversial claim is simple:

> People should not have accounts with every company. Their representative
> should.

This is Sign in with Apple after agents, not another chat bot.

## Why this is a product

A general agent can use a browser for one task. Delegate owns the durable
relationship between that agent and the internet:

- which identity it used;
- which services it joined;
- what each service knows;
- which browser profile has access;
- what the agent may do without approval;
- every promise, receipt, verification, and reply;
- how a person or household can revoke, share, or move that relationship.

The product is the relationship wallet. Chat is one way to give it work.

## The first-use loop

1. Sign in with a passkey.
2. Create a representative. Give it a name and an AgentMail address.
3. Give it one request, such as: "Find three meal-kit alternatives for two
   people. No olives. Keep the weekly cost below $90. Do not start a paid plan."
4. Delegate searches the current web and compares the available plans.
5. It creates a dedicated service identity when a site requires an account.
6. It receives verification email and continues without using the person's
   inbox.
7. The app streams each relationship and decision into one live view.
8. The user approves one plan or ends all of them.

The user gets value before any company replies. Public prices and terms produce
the initial comparison. Email makes the relationship durable after that point.

## The weekly loop

Delegate watches the relationships it owns. It can notice price changes,
renewals, new terms, delivery confirmations, failed payments, and marketing
pressure. Most events disappear into the audit trail. It shows the user only:

- a decision that needs consent;
- a promise that changed;
- money that will leave the account;
- a useful opportunity that matches an explicit rule.

The difference from an email firewall is ownership. The agent is the subscriber
and account holder. The user's inbox never enters the system.

## Household mode

A representative can belong to one person or a household. Each member has
private preferences and explicit approval rights.

For groceries, one shared representative could remember:

- no olives for Serg;
- no cilantro for his partner;
- Costco for bulk goods;
- Whole Foods for produce;
- ask both people before a substitution over $8;
- never place an order above the weekly limit.

The relationship with each retailer belongs to the household representative.
Another approved agent can use the same relationship without asking the humans
to sign in again.

## Why each sponsor is necessary

### Convex

Convex owns representatives, people, household permissions, service
relationships, browser profiles, tasks, evidence, approvals, and live state.
The interface updates while several jobs and email threads progress at once.

### AgentMail

Each representative gets an address. Service-specific aliases isolate
relationships. Verification, receipts, renewals, support messages, and replies
form the agent's audit trail. Removing AgentMail returns the product to borrowed
human identity and inbox forwarding.

### Firecrawl

Firecrawl searches current plans and policies, extracts structured facts, and
interacts with sites that require a live browser. Named profiles preserve login
state. Parallel work lets the representative compare services at the same time.

### OpenAI

OpenAI translates a person's rules into a bounded plan. It reconciles conflicting
facts, decides when a change matters, and asks for consent when it reaches a
limit. Every decision includes the evidence and rule that produced it.

### Auth v2

Passkeys establish the humans who control the representative. Authorization
separates personal memory, household memory, and the representative's external
identity.

## The three-minute demo

### 0:00 to 0:20

The user signs in and creates "Milo," a household representative. Milo receives
a real AgentMail address in the live interface.

### 0:20 to 0:45

The user says: "Find a meal plan for two people under $90. No olives. Do not
start a trial without asking."

Three research lanes start at once. Prices, menus, cancellation terms, and
delivery areas appear as Firecrawl returns them.

### 0:45 to 1:20

One service requires an email to continue. Milo uses its own address. A real
verification message reaches AgentMail. The relationship card changes live
from `waiting for email` to `verified`.

### 1:20 to 1:50

The second household member joins. They add "no cilantro." Convex recomputes the
shared result without exposing either person's private notes.

### 1:50 to 2:25

Milo presents one complete plan and two alternatives. Each item links to source
evidence. A paid-trial button stays locked because the user prohibited automatic
enrolment.

### 2:25 to 3:00

The user closes the task and opens the relationship wallet. It shows which
identity the service knows, what Milo accepted, the browser profile, the email
thread, and a single "end relationship" control.

End on:

> "I never gave the company my email, made a password, or opened its inbox. My
> representative did."

## The viral object

The shareable object is a **relationship receipt**. It is safe to publish and
shows:

- the work the representative completed;
- how many sites it checked;
- accounts and emails it handled;
- time or money saved;
- decisions it refused because of user rules;
- the final outcome.

Example:

> Milo checked 18 plans, created 3 service identities, rejected 4 hidden trials,
> and found a plan that saves $31 per week. I opened zero tabs.

This is more interesting than sharing an AI answer because it proves independent
work and user control at the same time.

## Product rules

1. The representative never impersonates the human. It identifies itself as an
   authorized agent when it communicates.
2. Every external relationship has one visible owner, identity, and audit trail.
3. The agent cannot spend money, accept a paid plan, or disclose protected data
   unless a specific rule permits it.
4. The user can inspect why the agent acted and correct the memory that caused it.
5. The app shows outcomes and decisions. Raw agent logs stay available but never
   become the main interface.
6. One person gets the complete product. Household collaboration makes it better
   but is not required.
7. A company reply improves the result but is never required for first-use value.

## What we should build for the hackathon

The hackathon version needs one honest relationship flow, not universal account
automation.

Build:

- passkey sign-in;
- one personal or household representative;
- a real AgentMail inbox;
- one Firecrawl comparison across several live services;
- one service signup or verification flow;
- a fixed permission model;
- a live relationship card and audit trail;
- one approval gate;
- one shareable relationship receipt.

Do not build:

- payment execution;
- a general password manager;
- arbitrary browser automation;
- support for every website;
- autonomous acceptance of legal terms;
- a developer-facing agent platform.

## Main risks

### The product can look like infrastructure

The relationship wallet must lead with human outcomes. Browser profiles,
aliases, and workflows remain details inside each relationship.

### Real sites resist automation

The demo must use a service where the flow is legal, stable, and testable. If no
public service meets that bar, create the real AgentMail relationship with a
participating newsletter or free service and use live public data for the
comparison. Do not fake a retailer checkout.

### The promise can become too broad

The first release is "one request without giving a company your identity." It
is not "an agent that does everything online."

### Agent identity is unsettled

That uncertainty is part of the product's point of view. Delegate should be
explicit about which actions came from the agent and which came from a human.

## Decision

This direction deserves a prototype if the central line feels true:

> **You own your representative. Your representative owns your accounts.**

If that line does not create tension or curiosity, we should discard the idea.
The implementation cannot rescue a weak premise.
