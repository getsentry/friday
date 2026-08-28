/// <reference types="vite/client" />

import { convexTest } from 'convex-test';
import { describe, expect, test } from 'vitest';
import { internal } from './_generated/api';
import schema from './schema';
import {
  type ConstraintInput,
  explicitSource,
  baseConstraints,
  locationConstraint,
  ingest,
} from '../test/eventTestSupport';

const modules = import.meta.glob(['./**/*.*s', '!./**/*.test.ts']);

describe('event lifecycle', () => {
  test('deduplicates actual Slack input and rejects a conflicting retry', async () => {
    const t = convexTest(schema, modules);
    const first = await ingest(t, { key: 'Ev-1' });
    const retry = await ingest(t, { key: 'Ev-1' });
    const events = await t.run((ctx) => ctx.db.query('events').take(2));
    const receipts = await t.run((ctx) =>
      ctx.db
        .query('eventIngestions')
        .withIndex('by_workspaceId_and_externalEventId', (query) =>
          query.eq('workspaceId', 'T1').eq('externalEventId', 'Ev-1'),
        )
        .take(2),
    );

    expect(retry.event._id).toBe(first.event._id);
    expect(events).toHaveLength(1);
    expect(receipts).toHaveLength(1);
    expect(first.event).toMatchObject({
      workspaceId: 'T1',
      channelId: 'C1',
      messageTs: 'Ev-1.001',
      threadTs: 'Ev-1.001',
      organizerId: 'U1',
      originalRequest: 'Book dinner next Thursday for eight people.',
      researchGeneration: 1,
      researchStartedAt: 1_000,
      bookingRoute: null,
      currentInquiryId: null,
      currentApprovalId: null,
      bookingId: null,
    });
    const ingestionLog = await t.query(internal.events.listLog, {
      eventId: first.event._id,
      paginationOpts: { cursor: null, numItems: 2 },
    });
    expect(ingestionLog.page).toHaveLength(1);
    expect(ingestionLog.page[0].beforeState).toBeNull();
    expect(ingestionLog.page[0].afterState).toEqual({
      revision: first.event.revision,
      phase: first.event.phase,
      researchGeneration: first.event.researchGeneration,
      researchStartedAt: first.event.researchStartedAt,
      selectedCandidateId: first.event.selectedCandidateId,
      bookingRoute: first.event.bookingRoute,
      currentInquiryId: first.event.currentInquiryId,
      currentApprovalId: first.event.currentApprovalId,
      bookingId: first.event.bookingId,
      nextAction: first.event.nextAction,
      updatedAt: first.event.updatedAt,
    });
    await expect(
      t.mutation(internal.events.ingestSlackRequest, {
        externalEventId: 'Ev-1',
        workspaceId: 'T1',
        channelId: 'C1',
        messageTs: 'Ev-1.001',
        threadTs: 'Ev-1.001',
        organizerId: 'U1',
        originalRequest: 'Book a different event.',
        receivedAt: 1_001,
        constraints: [],
      }),
    ).rejects.toThrow('different request');
  });

  test('includes normalized constraints in the Slack ingestion identity', async () => {
    const t = convexTest(schema, modules);
    const constraints = baseConstraints();
    const first = await ingest(t, { key: 'Ev-constraint-identity', constraints });
    const reordered = await ingest(t, {
      key: 'Ev-constraint-identity',
      constraints: [...constraints].reverse(),
    });
    expect(reordered.event._id).toBe(first.event._id);

    const changedConstraints: ConstraintInput[] = [
      constraints[0],
      {
        status: 'known',
        key: 'headcount',
        source: explicitSource(),
        value: { kind: 'headcount', value: 9 },
      },
    ];
    await expect(
      ingest(t, {
        key: 'Ev-constraint-identity',
        constraints: changedConstraints,
      }),
    ).rejects.toThrow('different request');
  });

  test('records explicit, default, prior-event, assumption, and unknown provenance', async () => {
    const t = convexTest(schema, modules);
    const prior = await ingest(t);
    const constraints: ConstraintInput[] = [
      ...baseConstraints(),
      {
        status: 'known',
        key: 'location',
        source: { kind: 'group_default', sourceId: 'channel:C1' },
        value: { kind: 'location', value: 'Toronto' },
      },
      {
        status: 'known',
        key: 'activityPreferences',
        source: { kind: 'prior_event', sourceEventId: prior.event._id },
        value: { kind: 'activity_preferences', values: ['quiet'] },
      },
      {
        status: 'known',
        key: 'timeWindow',
        source: {
          kind: 'working_assumption',
          rationale: 'The team normally starts dinner near 7 p.m.',
          derivedFrom: { kind: 'common_usage' },
        },
        value: {
          kind: 'time_window',
          startMinutes: 18 * 60 + 30,
          endMinutes: 20 * 60 + 30,
          timeZone: 'America/Toronto',
        },
      },
      {
        status: 'unknown',
        key: 'budget',
        source: { kind: 'unknown' },
        value: null,
        blocking: false,
        question: null,
        reason: null,
      },
    ];
    const event = await ingest(t, { constraints });
    expect(event.event.phase).toBe('research');
    expect(event.constraints.map((row) => row.definition.source.kind)).toEqual(
      expect.arrayContaining([
        'explicit',
        'group_default',
        'prior_event',
        'working_assumption',
        'unknown',
      ]),
    );

    const blankRationale: ConstraintInput = {
      status: 'known',
      key: 'timeWindow',
      source: {
        kind: 'working_assumption',
        rationale: ' ',
        derivedFrom: { kind: 'common_usage' },
      },
      value: {
        kind: 'time_window',
        startMinutes: 1_000,
        endMinutes: 1_100,
        timeZone: 'America/Toronto',
      },
    };
    await expect(ingest(t, { constraints: [blankRationale] })).rejects.toThrow('rationale');
  });

  test('rejects missing, cross-workspace, and self prior-event provenance', async () => {
    const t = convexTest(schema, modules);
    const deleted = await ingest(t, { key: 'deleted-source' });
    await t.run(async (ctx) => await ctx.db.delete('events', deleted.event._id));
    await expect(
      ingest(t, {
        constraints: [
          {
            status: 'known',
            key: 'location',
            source: { kind: 'prior_event', sourceEventId: deleted.event._id },
            value: { kind: 'location', value: 'Toronto' },
          },
        ],
      }),
    ).rejects.toThrow('does not exist');

    const otherWorkspace = await ingest(t, { key: 'other-workspace', workspaceId: 'T2' });
    await expect(
      ingest(t, {
        constraints: [
          {
            status: 'known',
            key: 'location',
            source: {
              kind: 'working_assumption',
              rationale: 'The other team usually meets there.',
              derivedFrom: { kind: 'prior_event', sourceEventId: otherWorkspace.event._id },
            },
            value: { kind: 'location', value: 'Toronto' },
          },
        ],
      }),
    ).rejects.toThrow('same workspace');

    const current = await ingest(t, { key: 'self-source' });
    await expect(
      t.mutation(internal.events.updateConstraints, {
        eventId: current.event._id,
        expectedRevision: current.event.revision,
        updatedAt: 1_100,
        actor: { kind: 'agent' },
        constraints: [
          {
            status: 'known',
            key: 'location',
            source: { kind: 'prior_event', sourceEventId: current.event._id },
            value: { kind: 'location', value: 'Toronto' },
          },
        ],
      }),
    ).rejects.toThrow('own event');
  });

  test('requires a focused question and reason only for a blocking unknown', async () => {
    const t = convexTest(schema, modules);
    const blocker: ConstraintInput = {
      status: 'unknown',
      key: 'accessibilityRequirements',
      source: { kind: 'unknown' },
      value: null,
      blocking: true,
      question: 'Does the venue need step-free access?',
      reason: 'Accessibility cannot be inferred safely.',
    };
    const blocked = await ingest(t, { constraints: [blocker] });
    expect(blocked.event.phase).toBe('intake');
    expect(blocked.event.nextAction).toMatchObject({
      owner: 'organizer',
      kind: 'resolve_blocking_constraint',
      evidenceRequired: 'Does the venue need step-free access?',
    });

    const invalidBlocker: ConstraintInput = { ...blocker, question: null };
    await expect(ingest(t, { constraints: [invalidBlocker] })).rejects.toThrow('focused question');

    const invalidNonblocker: ConstraintInput = {
      ...blocker,
      blocking: false,
      question: 'Do we have a preference?',
      reason: null,
    };
    await expect(ingest(t, { constraints: [invalidNonblocker] })).rejects.toThrow(
      'must not create a question',
    );
  });

  test('rejects a key-to-value mismatch at the boundary', async () => {
    const t = convexTest(schema, modules);
    // @ts-expect-error A headcount cannot carry a location value.
    const mismatch: ConstraintInput = {
      status: 'known',
      key: 'headcount',
      source: explicitSource(),
      value: { kind: 'location', value: 'eight' },
    };
    await expect(ingest(t, { constraints: [mismatch] })).rejects.toThrow();
  });

  test('moves to research when the final blocker resolves and treats identical updates as a no-op', async () => {
    const t = convexTest(schema, modules);
    const blocker: ConstraintInput = {
      status: 'unknown',
      key: 'location',
      source: { kind: 'unknown' },
      value: null,
      blocking: true,
      question: 'Which city should I search?',
      reason: 'No useful local search can start without a city.',
    };
    const blocked = await ingest(t, { constraints: [blocker] });
    const resolved = await t.mutation(internal.events.updateConstraints, {
      eventId: blocked.event._id,
      expectedRevision: blocked.event.revision,
      updatedAt: 1_100,
      actor: { kind: 'slack_user', slackUserId: 'U1' },
      constraints: [locationConstraint()],
    });
    expect(resolved.event.phase).toBe('research');
    expect(resolved.event.revision).toBe(blocked.event.revision + 1);

    const unchanged = await t.mutation(internal.events.updateConstraints, {
      eventId: resolved.event._id,
      expectedRevision: resolved.event.revision,
      updatedAt: 1_200,
      actor: { kind: 'agent' },
      constraints: [locationConstraint()],
    });
    expect(unchanged.event.revision).toBe(resolved.event.revision);
    expect(unchanged.event.updatedAt).toBe(resolved.event.updatedAt);
    const log = await t.query(internal.events.listLog, {
      eventId: resolved.event._id,
      paginationOpts: { cursor: null, numItems: 10 },
    });
    expect(log.page.find((entry) => entry.details.kind === 'constraints_updated')).toMatchObject({
      details: {
        kind: 'constraints_updated',
        changes: [
          {
            key: 'location',
            before: { status: 'unknown', key: 'location', blocking: true },
            after: { status: 'known', key: 'location', value: { value: 'Toronto' } },
          },
        ],
      },
    });
  });
});
