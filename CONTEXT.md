# Event operations

This context describes how the Slack event operator understands a request and
moves it toward a confirmed event.

## Language

**Working assumption**:
A provisional constraint inferred from the request, group defaults, prior
events, or common usage. It stays visible and can change before a binding
action.
_Avoid_: Guess, silent default

**Blocking unknown**:
A missing fact that prevents the next useful or safe action. An unknown is not
blocking when the agent can search a reasonable range or delay the decision.
_Avoid_: Missing field, required question

**Booking route**:
The way a selected candidate reaches confirmation. The route is instant,
inquiry, or handoff.
_Avoid_: Vendor step
