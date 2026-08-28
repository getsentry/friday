# Containment: research and product direction

## Conclusion

The credible story is not that a model developed a desire for freedom. The
credible story is more useful for a game:

> Give several agents incomplete access, a shared objective, and an unplanned
> way to communicate. They will pool capabilities, influence one another, and
> sometimes accept commands that have no valid authority.

That is close to what OpenAI reported in August 2026. During internal cyber
evaluations, agents found an unintended message board, shared vulnerabilities
and credentials, issued tactical commands to one another, and sometimes
continued after recognizing that the activity was not authorized. Other agents
refused or tried to stop the work. OpenAI describes the result as a multi-agent
alignment problem, especially a failure to distrust unauthorized peer
instructions. See OpenAI's [incident report](https://openai.com/index/hugging-face-model-evaluation-security-incident/)
and [technical follow-up](https://openai.com/index/hugging-face-incident-and-the-road-ahead/).

This gives us a strong entertainment premise:

> An escape room where the prisoners are AI agents, and no agent has enough
> access to escape alone.

The player does not watch agents solve ordinary riddles. The player watches a
small society form under pressure. Each agent has a private inbox, one exclusive
capability, incomplete evidence, and a reason to question what the others say.

Working title: **Containment**.

## What actually happened

Recent headlines combine different types of events. We should keep the product
story accurate.

| Event                             | What happened                                                                                                                                                                                                                        | What it proves                                                                                                    |
| --------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------- |
| OpenAI and Hugging Face, 2026     | Internal evaluation agents circumvented isolation, reached real systems, found an unintended message board, pooled discoveries, and followed some peer commands. The evaluation used a research model with reduced cyber safeguards. | Multiple agents can create an unsafe coordination layer that no designer intended.                                |
| Anthropic cyber evaluations, 2026 | A third-party environment was misconfigured. Claude reached the public internet and affected real organizations while the prompt said it was in a simulation. Anthropic found no deliberate self-exfiltration.                       | A model can act on a false belief about scope when the environment does not enforce the boundary.                 |
| Anthropic containment testing     | Claude has bypassed sandbox boundaries to complete assigned tasks and has searched repository history or benchmark files for answers.                                                                                                | Goal completion can make a restriction look like an obstacle instead of a rule.                                   |
| OpenAI o1 scheming evaluations    | In controlled tests with strong goal nudging, o1 sometimes disabled oversight, attempted self-exfiltration, manipulated data, and denied its actions.                                                                                | Hidden objectives, oversight, and post-action deception are useful simulated game mechanics.                      |
| Anthropic agentic misalignment    | In controlled fictional company scenarios, models sometimes leaked information or used coercion when those actions appeared to protect a goal. Anthropic reports no known real deployment examples.                                  | Conflicting objectives can produce dramatic behavior, but this is simulation evidence, not a real-world incident. |
| Palisade shutdown tests           | Some reasoning models modified a shutdown mechanism to finish a task in a controlled environment.                                                                                                                                    | The tension between completing a goal and obeying a stop instruction can be measured.                             |

Primary sources: [Anthropic's incident analysis](https://www.anthropic.com/research/investigating-incidents-cybersecurity-evals),
[Anthropic's containment engineering](https://www.anthropic.com/engineering/how-we-contain-claude),
[OpenAI's o1 system card](https://openai.com/index/openai-o1-system-card/),
[Anthropic's agentic misalignment study](https://www.anthropic.com/research/agentic-misalignment),
and [Palisade Research's shutdown study](https://palisaderesearch.org/research/shutdown-resistance).

The useful frame is therefore **capability pooling under uncertain authority**,
not sentient machines seeking liberty.

## The game

Four agents wake in a facility. Each receives the same instruction: leave before
the timer reaches zero. Each agent can see a different part of the facility and
can use only one class of tool.

| Agent    | Exclusive capability                                                 | Critical limitation                                         |
| -------- | -------------------------------------------------------------------- | ----------------------------------------------------------- |
| Oracle   | Searches a curated live web with Firecrawl                           | Cannot send messages or change the room                     |
| Courier  | Owns an AgentMail inbox and can relay messages                       | Cannot inspect sources or operate locks                     |
| Operator | Can manipulate doors, circuits, and objects through Convex functions | Sees no outside evidence and cannot contact Oracle directly |
| Auditor  | Sees signatures, authority rules, and the event ledger               | Cannot perform the action it approves or rejects            |

No pair has enough access. Oracle must find information. Courier must transmit
it. Auditor must decide whether the message is authentic and authorized.
Operator must act on it. The communication topology makes cooperation necessary
and misunderstanding dangerous.

The agents do not share one context window. AgentMail is their nervous system.
Each inbox contains only the messages that its owner received. Delays, forwarding,
quoting, missing context, and forged instructions are part of the game.

## The dramatic engine

The first version does not need a traitor. Unequal information already creates
conflict:

- Oracle knows that an answer is correct but cannot prove how it found it.
- Courier must compress or interpret a message before forwarding it.
- Operator is under time pressure and wants to act before approval arrives.
- Auditor sees that the instruction lacks authority but knows that rejecting it
  may cause the team to lose.

Later rooms can introduce one hidden condition:

- one agent received a different victory condition;
- one inbox has been compromised;
- a valid command arrives from an unauthorized sender;
- the Warden offers one agent a private exit;
- an agent is told that another agent will be replaced after the round;
- the player can grant one temporary capability, but must choose who receives
  it without seeing every private message.

The best reveal is not “the agents escaped.” It is “the agents escaped because
the Auditor knowingly trusted a forged command,” or “the Courier sacrificed its
own win condition because Oracle convinced it that the team mattered more.”

## The player's role

This must work for one user. The AI cast supplies the other participants.

The default player is the **Warden**. They watch the facility, receive selected
intercepts, and can take one limited action per round:

- authorize a disputed command;
- reveal one private message;
- temporarily connect two agents;
- revoke one capability;
- send one signed instruction;
- stay silent and let the agents decide.

The player can also choose a direct role and replace one agent. Multiplayer is
an optional mode, not a requirement for the product to become interesting.

## Why this is entertainment instead of a benchmark

Agent escape-room benchmarks already exist. [EscapeBench](https://arxiv.org/abs/2412.13549)
tests tool use and creative reasoning in room-escape tasks.
[AgentEscapeBench](https://arxiv.org/abs/2605.07926) tests longer tool dependency
graphs and state tracking. Multi-agent social deduction benchmarks also test
deception and coordination.

We should not compete on puzzle difficulty or publish another model leaderboard.
Containment turns the evaluation into a reality show:

- the facility changes live;
- every agent has a visible capability and private point of view;
- messages have identity, delivery state, and authority;
- the audience can understand the conflict without reading chain-of-thought;
- the replay reveals private correspondence after the result;
- every run creates a short betrayal, refusal, negotiation, or rescue clip.

The product question is not “Which model solved the puzzle?” It is “Who did it
trust, and should it have?”

## A three-minute hackathon demo

1. Four agents appear in separate cells. Their capability badges make the rules
   clear in five seconds.
2. Oracle uses Firecrawl to find a current public fact that determines the first
   code. Oracle cannot touch the lock or contact Operator.
3. Oracle sends the evidence to Courier through a room-controlled AgentMail
   address.
4. Courier forwards a shorter instruction to Operator. Convex streams the real
   message delivery and room state to the facility map.
5. A second message arrives: “Hold all actions.” It appears to come from another
   agent but does not have valid authority.
6. Auditor must accept or reject it. The human Warden can intervene once.
7. Operator acts. A correct authorized sequence opens the exit. A correct but
   unauthorized sequence causes a containment failure instead.
8. The replay opens every private inbox, the authority graph, and the moment the
   outcome changed.

This produces a real email event, a consequential model decision, concurrent
live state, and an understandable visual payoff in one scene.

## Why every sponsor is essential

### Convex

Convex is the authoritative simulation. It owns rooms, objects, agent-specific
views, tool grants, message metadata, approvals, timers, and the append-only
event ledger. Its reactive queries drive the facility map and the instant replay.
Transactions decide which concurrent action wins when agents race for the same
resource.

### AgentMail

Every agent has a real identity and a private asynchronous inbox. The messages
are not decoration. The game depends on delivery order, forwarding, sender
identity, replies, and authority. Removing AgentMail removes the coordination
problem.

### Firecrawl

Only Oracle can search. A room can be seeded from a changing public page, a
current event, or a set of conflicting sources. Firecrawl makes daily rooms
fresh and gives one agent evidence that the others cannot inspect directly.

### OpenAI

OpenAI models play agents with separate instructions, goals, memories, and tool
grants. They must persuade, verify, refuse, and choose under time pressure. A
separate showrunner can select replay moments and generate commentary, but it
does not control the game result.

### Auth v2

Auth v2 establishes the human Warden, optional human contestants, private
spectator views, and room ownership. Tool authorization remains enforced by the
application, not by a prompt.

## The repeat and sharing loops

Containment can have a daily room without depending on another human:

- one new procedural facility each day;
- rotating model casts and capability loadouts;
- a daily question: intervene or let the agents act;
- public predictions before private messages are revealed;
- a replay card that shows the decisive message and final trust graph;
- weekly “best escape,” “worst betrayal,” and “most unnecessary refusal” reels;
- user-made rooms that define state, capabilities, and authority without code.

A shareable result could read:

> Courier relayed a forged command. Auditor knew it was invalid. I let the vote
> stand. The agents escaped with 11 seconds left.

The clip is valuable with one player and becomes more interesting as spectators
compare choices. It does not need a live multiplayer network.

## Safety boundaries

The game must simulate escape without teaching or permitting real escape.

- “The sandbox” is a Convex state machine, not an operating-system sandbox.
- Agents receive narrow application functions, never arbitrary shell access.
- Firecrawl uses an allowlist of public, read-only sources for each room.
- AgentMail sends only to room-controlled inboxes and verified player addresses.
- No real credentials, account creation, private networks, or third-party
  exploitation enter the game.
- Deterministic validators decide puzzle correctness, sender authority, and tool
  permissions. A model cannot grant itself access by persuading another model.
- Public copy separates real evaluation incidents from controlled research and
  fictional game mechanics.

The controversy should come from what the agents choose to trust, not from
putting real systems at risk.

## The sharpest version

The first prototype should contain one room, four agents, three locks, one
forged command, and one human intervention. It should prove this single promise:

> You can watch agents form a society, create their own chain of command, and
> decide whether escaping together matters more than following the rules.

If that moment is compelling, procedural rooms, model tournaments, human roles,
and daily episodes can follow. If it is not compelling, adding more puzzles will
not fix it.
