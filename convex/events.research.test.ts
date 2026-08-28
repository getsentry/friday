/// <reference types="vite/client" />

import { convexTest } from 'convex-test';
import { describe, expect, test } from 'vitest';
import { internal } from './_generated/api';
import schema from './schema';
import {
  type BookingRoute,
  explicitSource,
  baseConstraints,
  satisfyingConstraintFits,
  ingest,
  candidate,
  researchAndSelect,
} from '../test/eventTestSupport';

const modules = import.meta.glob(['./**/*.*s', '!./**/*.test.ts']);

describe('event lifecycle', () => {
  test('upserts candidates by source URL with minor-unit money and bounded totals', async () => {
    const t = convexTest(schema, modules);
    const event = await ingest(t);
    const firstCandidate = candidate('instant', 'https://example.com/shared');
    const saved = await t.mutation(internal.events.saveCandidates, {
      eventId: event.event._id,
      expectedRevision: event.event.revision,
      savedAt: 1_100,
      candidates: [firstCandidate],
    });
    expect(saved.candidates[0]).toMatchObject({
      category: 'restaurant',
      address: '1 Front Street, Toronto, ON',
      sourceUrl: 'https://example.com/shared',
      estimatedTotalAmountMinor: 94_000,
      currency: 'CAD',
      createdAt: 1_100,
      updatedAt: 1_100,
    });

    const updatedCandidate = candidate('instant', 'https://example.com/shared', {
      sourceEvidence: {
        kind: 'web',
        fetchedAt: 1_200,
        title: 'Updated booking page',
        excerpt: 'The venue published a newer availability result.',
      },
    });
    const updated = await t.mutation(internal.events.saveCandidates, {
      eventId: saved.event._id,
      expectedRevision: saved.event.revision,
      savedAt: 1_200,
      candidates: [updatedCandidate],
    });
    expect(updated.candidates).toHaveLength(1);
    expect(updated.candidates[0]).toMatchObject({
      createdAt: 1_100,
      updatedAt: 1_200,
      sourceEvidence: { fetchedAt: 1_200 },
    });
    const candidateLog = await t.query(internal.events.listLog, {
      eventId: updated.event._id,
      paginationOpts: { cursor: null, numItems: 10 },
    });
    expect(
      candidateLog.page.find((entry) => entry.revision === updated.event.revision),
    ).toMatchObject({
      details: {
        kind: 'candidates_saved',
        changes: [
          {
            sourceUrl: 'https://example.com/shared',
            before: { sourceEvidence: { fetchedAt: 1_100 } },
            after: { sourceEvidence: { fetchedAt: 1_200 } },
          },
        ],
      },
    });

    const nineMore = Array.from({ length: 9 }, (_, index) =>
      candidate('instant', `https://example.com/candidate-${index}`, {
        sourceEvidence: {
          kind: 'web',
          fetchedAt: 1_300,
          title: `Candidate ${index} booking page`,
          excerpt: 'Availability checked during the current research window.',
        },
      }),
    );
    const full = await t.mutation(internal.events.saveCandidates, {
      eventId: updated.event._id,
      expectedRevision: updated.event.revision,
      savedAt: 1_300,
      candidates: nineMore,
    });
    await expect(
      t.mutation(internal.events.saveCandidates, {
        eventId: full.event._id,
        expectedRevision: full.event.revision,
        savedAt: 1_400,
        candidates: [
          candidate('instant', 'https://example.com/eleventh', {
            sourceEvidence: {
              kind: 'web',
              fetchedAt: 1_400,
              title: 'Eleventh candidate booking page',
              excerpt: 'Availability checked during the current research window.',
            },
          }),
        ],
      }),
    ).rejects.toThrow('at most 10 candidates');
  });

  test('accepts evidence fetched earlier in the same research generation', async () => {
    const t = convexTest(schema, modules);
    const event = await ingest(t);
    const first = await t.mutation(internal.events.saveCandidates, {
      eventId: event.event._id,
      expectedRevision: event.event.revision,
      savedAt: 1_200,
      candidates: [
        candidate('instant', 'https://example.com/generation-a', {
          sourceEvidence: {
            kind: 'web',
            fetchedAt: 1_200,
            title: 'Candidate A booking page',
            excerpt: 'Availability checked in the current research generation.',
          },
        }),
      ],
    });
    const second = await t.mutation(internal.events.saveCandidates, {
      eventId: first.event._id,
      expectedRevision: first.event.revision,
      savedAt: 1_300,
      candidates: [
        candidate('instant', 'https://example.com/generation-b', {
          sourceEvidence: {
            kind: 'web',
            fetchedAt: 1_150,
            title: 'Candidate B booking page',
            excerpt: 'Availability checked before candidate A was saved.',
          },
          constraintFits: satisfyingConstraintFits(baseConstraints(), 1_150),
        }),
      ],
    });
    expect(second.event).toMatchObject({
      researchGeneration: 1,
      researchStartedAt: 1_000,
      updatedAt: 1_300,
    });
    expect(second.candidates.map((item) => item.sourceUrl)).toEqual([
      'https://example.com/generation-a',
      'https://example.com/generation-b',
    ]);
  });

  test('rejects a revision timestamp earlier than the current event timestamp', async () => {
    const t = convexTest(schema, modules);
    const event = await ingest(t);
    const saved = await t.mutation(internal.events.saveCandidates, {
      eventId: event.event._id,
      expectedRevision: event.event.revision,
      savedAt: 1_100,
      candidates: [candidate()],
    });
    await expect(
      t.mutation(internal.events.finishResearch, {
        eventId: saved.event._id,
        expectedRevision: saved.event.revision,
        finishedAt: 1_099,
      }),
    ).rejects.toThrow('cannot be earlier');
  });

  test('requires sourced satisfying fit evidence for every known candidate constraint', async () => {
    const t = convexTest(schema, modules);
    const event = await ingest(t);
    await expect(
      t.mutation(internal.events.saveCandidates, {
        eventId: event.event._id,
        expectedRevision: event.event.revision,
        savedAt: 1_100,
        candidates: [
          candidate('instant', 'https://example.com/missing-fit', {
            constraintFits: satisfyingConstraintFits().filter((fit) => fit.key !== 'headcount'),
          }),
        ],
      }),
    ).rejects.toThrow('every known constraint');
    await expect(
      t.mutation(internal.events.saveCandidates, {
        eventId: event.event._id,
        expectedRevision: event.event.revision,
        savedAt: 1_100,
        candidates: [
          candidate('instant', 'https://example.com/negative-fit', {
            constraintFits: satisfyingConstraintFits().map((fit) =>
              fit.key === 'headcount' ? { ...fit, outcome: 'does_not_satisfy' as const } : fit,
            ),
          }),
        ],
      }),
    ).rejects.toThrow('every known constraint');
    await expect(
      t.mutation(internal.events.saveCandidates, {
        eventId: event.event._id,
        expectedRevision: event.event.revision,
        savedAt: 1_100,
        candidates: [
          candidate('instant', 'https://example.com/stale-fit', {
            constraintFits: satisfyingConstraintFits(baseConstraints(), 999),
          }),
        ],
      }),
    ).rejects.toThrow('current research window');
  });

  test('requires viability and the latest revision before research can finish', async () => {
    const t = convexTest(schema, modules);
    const event = await ingest(t);
    const rejected = candidate('instant', 'https://example.com/rejected', {
      status: 'rejected',
      rejectionReason: 'The venue is over budget.',
    });
    const saved = await t.mutation(internal.events.saveCandidates, {
      eventId: event.event._id,
      expectedRevision: event.event.revision,
      savedAt: 1_100,
      candidates: [rejected],
    });
    await expect(
      t.mutation(internal.events.finishResearch, {
        eventId: saved.event._id,
        expectedRevision: saved.event.revision,
        finishedAt: 1_200,
      }),
    ).rejects.toThrow('viable candidate');
    await expect(
      t.mutation(internal.events.finishResearch, {
        eventId: saved.event._id,
        expectedRevision: event.event.revision,
        finishedAt: 1_200,
      }),
    ).rejects.toThrow('latest snapshot');
  });

  test('branches inquiry through outreach while instant and handoff prepare approval in decision', async () => {
    for (const route of ['instant', 'inquiry', 'handoff'] satisfies BookingRoute[]) {
      const t = convexTest(schema, modules);
      const { selected } = await researchAndSelect(t, route);
      expect(selected.event.bookingRoute).toBe(route);
      if (route === 'inquiry') {
        expect(selected.event).toMatchObject({
          phase: 'outreach',
          nextAction: { owner: 'agent', kind: 'send_vendor_inquiry' },
        });
      } else {
        expect(selected.event).toMatchObject({
          phase: 'decision',
          nextAction: { owner: 'agent', kind: 'prepare_booking_approval' },
        });
      }
    }
  });

  test('a decision constraint change clears selection and route and returns to research', async () => {
    const t = convexTest(schema, modules);
    const { selected } = await researchAndSelect(t, 'instant');
    const changed = await t.mutation(internal.events.updateConstraints, {
      eventId: selected.event._id,
      expectedRevision: selected.event.revision,
      updatedAt: 1_350,
      actor: { kind: 'slack_user', slackUserId: 'U1' },
      constraints: [
        {
          status: 'known',
          key: 'headcount',
          source: explicitSource('1710000000.002'),
          value: { kind: 'headcount', value: 10 },
        },
      ],
    });
    expect(changed.event).toMatchObject({
      phase: 'research',
      researchGeneration: 2,
      researchStartedAt: 1_350,
      selectedCandidateId: null,
      bookingRoute: null,
      currentInquiryId: null,
      currentApprovalId: null,
      nextAction: { kind: 'research_candidates' },
    });
    expect(changed.candidates).toHaveLength(0);
    await expect(
      t.mutation(internal.events.finishResearch, {
        eventId: changed.event._id,
        expectedRevision: changed.event.revision,
        finishedAt: 1_400,
      }),
    ).rejects.toThrow('viable candidate');

    await expect(
      t.mutation(internal.events.saveCandidates, {
        eventId: changed.event._id,
        expectedRevision: changed.event.revision,
        savedAt: 1_400,
        candidates: [candidate('instant')],
      }),
    ).rejects.toThrow('current research window');
    const refreshed = await t.mutation(internal.events.saveCandidates, {
      eventId: changed.event._id,
      expectedRevision: changed.event.revision,
      savedAt: 1_400,
      candidates: [
        candidate('instant', 'https://example.com/instant', {
          sourceEvidence: {
            kind: 'web',
            fetchedAt: 1_400,
            title: 'Refreshed instant venue booking page',
            excerpt: 'Availability and booking terms checked after the constraint change.',
          },
        }),
      ],
    });
    expect(refreshed.candidates[0]).toMatchObject({ researchGeneration: 2 });
    expect(refreshed.candidates[0]._id).not.toBe(selected.candidates[0]._id);
    const researched = await t.mutation(internal.events.finishResearch, {
      eventId: refreshed.event._id,
      expectedRevision: refreshed.event.revision,
      finishedAt: 1_500,
    });
    expect(researched.event.phase).toBe('decision');
  });
});
