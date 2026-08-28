import type { Infer } from 'convex/values';
import type { Doc, Id } from './_generated/dataModel';
import type { MutationCtx } from './_generated/server';
import { normalizeConstraints, hasBlockingUnknown, sameConstraint } from './eventConstraints';
import { constraintInput, eventActor } from './eventModel';
import { appendRevision, loadSnapshot, type RevisionChange, revisionState } from './eventStore';
import { assertExpectedRevision, intakeNextAction, researchNextAction } from './eventTransitions';
import { assertNonnegativeInteger, assertText, fail } from './eventValidation';

type ConstraintInput = Infer<typeof constraintInput>;
type Actor = Infer<typeof eventActor>;

export type IngestSlackRequestArgs = {
  externalEventId: string;
  workspaceId: string;
  channelId: string;
  messageTs: string;
  threadTs: string;
  organizerId: string;
  originalRequest: string;
  receivedAt: number;
  constraints: ConstraintInput[];
};

export type UpdateConstraintsArgs = {
  eventId: Id<'events'>;
  expectedRevision: number;
  updatedAt: number;
  actor: Actor;
  constraints: ConstraintInput[];
};

type IngestionIdentity = {
  workspaceId: string;
  channelId: string;
  messageTs: string;
  threadTs: string;
  organizerId: string;
  originalRequest: string;
};

type CanonicalConstraints = {
  version: 1;
  constraints: ConstraintInput[];
};

type IngestionRecord = {
  identity: IngestionIdentity;
  eventId: Id<'events'>;
  fingerprint: string;
};

type ConstraintWrite = {
  eventId: Id<'events'>;
  existing: Doc<'eventConstraints'>[];
  changes: ReturnType<typeof constraintChanges>;
  updatedAt: number;
};

function normalizeIdentity(args: IngestSlackRequestArgs): IngestionIdentity {
  return {
    workspaceId: assertText(args.workspaceId, 'Slack workspace ID'),
    channelId: assertText(args.channelId, 'Slack channel ID'),
    messageTs: assertText(args.messageTs, 'Slack message timestamp'),
    threadTs: assertText(args.threadTs, 'Slack thread timestamp'),
    organizerId: assertText(args.organizerId, 'Organizer Slack user ID'),
    originalRequest: assertText(args.originalRequest, 'Original Slack request', 4_000),
  };
}

function constraintsFingerprint(constraints: ConstraintInput[]): string {
  const canonical: CanonicalConstraints = {
    version: 1,
    constraints: [...constraints].sort((left, right) => left.key.localeCompare(right.key)),
  };
  return JSON.stringify(canonical);
}

function nextActionForConstraints(constraints: ConstraintInput[]) {
  return hasBlockingUnknown(constraints) ? intakeNextAction(constraints) : researchNextAction();
}

function priorEventIds(constraints: ConstraintInput[]): Id<'events'>[] {
  const ids = new Set<Id<'events'>>();
  for (const constraint of constraints) {
    if (constraint.status !== 'known') {
      continue;
    }
    if (constraint.source.kind === 'prior_event') {
      ids.add(constraint.source.sourceEventId);
    }
    if (
      constraint.source.kind === 'working_assumption' &&
      constraint.source.derivedFrom.kind === 'prior_event'
    ) {
      ids.add(constraint.source.derivedFrom.sourceEventId);
    }
  }
  return [...ids];
}

async function validatePriorEvents(
  ctx: MutationCtx,
  workspaceId: string,
  constraints: ConstraintInput[],
  currentEventId: Id<'events'> | null,
): Promise<void> {
  for (const sourceEventId of priorEventIds(constraints)) {
    if (sourceEventId === currentEventId) {
      fail('A constraint cannot use its own event as prior-event provenance.');
    }
    const sourceEvent = await ctx.db.get('events', sourceEventId);
    if (!sourceEvent) {
      fail('A prior-event provenance reference does not exist.');
    }
    if (sourceEvent.workspaceId !== workspaceId) {
      fail('Prior-event provenance must reference the same workspace.');
    }
  }
}

function validateIngestionIdentity(
  receipt: Doc<'eventIngestions'>,
  identity: IngestionIdentity,
  fingerprint: string,
): void {
  if (
    receipt.workspaceId !== identity.workspaceId ||
    receipt.channelId !== identity.channelId ||
    receipt.messageTs !== identity.messageTs ||
    receipt.threadTs !== identity.threadTs ||
    receipt.organizerId !== identity.organizerId ||
    receipt.originalRequest !== identity.originalRequest ||
    receipt.constraintsFingerprint !== fingerprint
  ) {
    fail('This Slack event ID was already used for a different request.');
  }
}

async function findReceipt(ctx: MutationCtx, workspaceId: string, externalEventId: string) {
  return await ctx.db
    .query('eventIngestions')
    .withIndex('by_workspaceId_and_externalEventId', (query) =>
      query.eq('workspaceId', workspaceId).eq('externalEventId', externalEventId),
    )
    .unique();
}

async function createEvent(
  ctx: MutationCtx,
  args: IngestSlackRequestArgs,
  identity: IngestionIdentity,
  constraints: ConstraintInput[],
): Promise<Id<'events'>> {
  const phase = hasBlockingUnknown(constraints) ? 'intake' : 'research';
  const eventId = await ctx.db.insert('events', {
    ...identity,
    phase,
    revision: 1,
    researchGeneration: 1,
    researchStartedAt: args.receivedAt,
    selectedCandidateId: null,
    bookingRoute: null,
    currentInquiryId: null,
    currentApprovalId: null,
    bookingId: null,
    nextAction: nextActionForConstraints(constraints),
    createdAt: args.receivedAt,
    updatedAt: args.receivedAt,
  });
  for (const definition of constraints) {
    await ctx.db.insert('eventConstraints', {
      eventId,
      definition,
      createdAt: args.receivedAt,
      updatedAt: args.receivedAt,
    });
  }
  return eventId;
}

async function recordIngestion(
  ctx: MutationCtx,
  args: IngestSlackRequestArgs,
  record: IngestionRecord,
): Promise<void> {
  const { identity, eventId, fingerprint } = record;
  const externalEventId = assertText(args.externalEventId, 'Slack external event ID');
  await ctx.db.insert('eventIngestions', {
    ...identity,
    externalEventId,
    constraintsFingerprint: fingerprint,
    eventId,
    receivedAt: args.receivedAt,
  });
  const event = await ctx.db.get('events', eventId);
  if (!event) {
    fail('The ingested event could not be loaded.');
  }
  await ctx.db.insert('eventLogs', {
    eventId,
    revision: 1,
    beforeState: null,
    afterState: revisionState(event),
    actor: { kind: 'slack_user', slackUserId: identity.organizerId },
    details: { kind: 'event_ingested', externalEventId },
    createdAt: args.receivedAt,
  });
}

export async function ingestSlackRequestHandler(ctx: MutationCtx, args: IngestSlackRequestArgs) {
  const identity = normalizeIdentity(args);
  const externalEventId = assertText(args.externalEventId, 'Slack external event ID');
  assertNonnegativeInteger(args.receivedAt, 'Received timestamp', Number.MAX_SAFE_INTEGER);
  const constraints = normalizeConstraints(args.constraints);
  const fingerprint = constraintsFingerprint(constraints);
  const receipt = await findReceipt(ctx, identity.workspaceId, externalEventId);
  if (receipt) {
    validateIngestionIdentity(receipt, identity, fingerprint);
    return await loadSnapshot(ctx, receipt.eventId);
  }
  await validatePriorEvents(ctx, identity.workspaceId, constraints, null);
  const eventId = await createEvent(ctx, args, identity, constraints);
  await recordIngestion(ctx, args, { identity, eventId, fingerprint });
  return await loadSnapshot(ctx, eventId);
}

function constraintChanges(existing: Doc<'eventConstraints'>[], updates: ConstraintInput[]) {
  const existingByKey = new Map(existing.map((row) => [row.definition.key, row]));
  return updates
    .filter((update) => {
      const current = existingByKey.get(update.key);
      return !current || !sameConstraint(current.definition, update);
    })
    .map((after) => ({
      key: after.key,
      before: existingByKey.get(after.key)?.definition ?? null,
      after,
    }));
}

function mergeConstraints(
  existing: Doc<'eventConstraints'>[],
  updates: ConstraintInput[],
): ConstraintInput[] {
  const mergedByKey = new Map(existing.map((row) => [row.definition.key, row.definition]));
  for (const update of updates) {
    mergedByKey.set(update.key, update);
  }
  return normalizeConstraints([...mergedByKey.values()]);
}

async function writeConstraintChanges(ctx: MutationCtx, write: ConstraintWrite): Promise<void> {
  const { eventId, existing, changes, updatedAt } = write;
  const existingByKey = new Map(existing.map((row) => [row.definition.key, row]));
  for (const change of changes) {
    const current = existingByKey.get(change.key);
    if (current) {
      await ctx.db.patch('eventConstraints', current._id, {
        definition: change.after,
        updatedAt,
      });
    } else {
      await ctx.db.insert('eventConstraints', {
        eventId,
        definition: change.after,
        createdAt: updatedAt,
        updatedAt,
      });
    }
  }
}

function constraintRevisionChange(
  event: Doc<'events'>,
  merged: ConstraintInput[],
  args: UpdateConstraintsArgs,
  changes: ReturnType<typeof constraintChanges>,
): RevisionChange {
  const resetDecision = event.phase === 'decision';
  return {
    patch: {
      phase: hasBlockingUnknown(merged) ? 'intake' : 'research',
      researchGeneration: event.researchGeneration + 1,
      researchStartedAt: args.updatedAt,
      selectedCandidateId: resetDecision ? null : event.selectedCandidateId,
      bookingRoute: resetDecision ? null : event.bookingRoute,
      currentInquiryId: resetDecision ? null : event.currentInquiryId,
      currentApprovalId: resetDecision ? null : event.currentApprovalId,
      nextAction: nextActionForConstraints(merged),
    },
    actor: args.actor,
    details: { kind: 'constraints_updated', changes },
    changedAt: args.updatedAt,
  };
}

export async function updateConstraintsHandler(ctx: MutationCtx, args: UpdateConstraintsArgs) {
  if (args.constraints.length === 0) {
    fail('Provide at least one constraint update.');
  }
  const updates = normalizeConstraints(args.constraints);
  const event = await ctx.db.get('events', args.eventId);
  if (!event) {
    fail('Event not found.');
  }
  assertExpectedRevision(event, args.expectedRevision);
  if (event.phase !== 'intake' && event.phase !== 'research' && event.phase !== 'decision') {
    fail('Constraints cannot change during this event phase.');
  }
  await validatePriorEvents(ctx, event.workspaceId, updates, event._id);
  const existing = await ctx.db
    .query('eventConstraints')
    .withIndex('by_eventId', (query) => query.eq('eventId', args.eventId))
    .take(17);
  const changes = constraintChanges(existing, updates);
  if (changes.length === 0) {
    return await loadSnapshot(ctx, args.eventId);
  }
  const merged = mergeConstraints(existing, updates);
  await writeConstraintChanges(ctx, {
    eventId: args.eventId,
    existing,
    changes,
    updatedAt: args.updatedAt,
  });
  await appendRevision(ctx, event, constraintRevisionChange(event, merged, args, changes));
  return await loadSnapshot(ctx, args.eventId);
}
