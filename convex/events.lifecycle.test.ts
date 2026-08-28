/// <reference types="vite/client" />

import { convexTest } from 'convex-test';
import { describe, expect, test } from 'vitest';
import { internal } from './_generated/api';
import schema from './schema';
import {
  ingest,
  researchAndSelect,
  exactAction,
  requestApproval,
  approve,
  evidenceFor,
  operationId,
} from '../test/eventTestSupport';

const modules = import.meta.glob(['./**/*.*s', '!./**/*.test.ts']);

describe('event lifecycle', () => {
  test('route failure works in outreach and invalidates old booking approvals', async () => {
    const t = convexTest(schema, modules);
    const { selected: outreach } = await researchAndSelect(t, 'inquiry');
    const inquiryFailed = await t.mutation(internal.events.recordRouteFailure, {
      eventId: outreach.event._id,
      expectedRevision: outreach.event.revision,
      failedAt: 1_350,
      reason: 'The venue declined the inquiry.',
    });
    expect(inquiryFailed.event).toMatchObject({
      phase: 'decision',
      selectedCandidateId: null,
      bookingRoute: null,
      currentApprovalId: null,
    });

    const requested = await requestApproval(t, 'instant');
    const oldApprovalId = requested.event.currentApprovalId;
    if (oldApprovalId === null) {
      throw new Error('Missing old approval.');
    }
    const booking = await approve(t, requested);
    const failed = await t.mutation(internal.events.recordRouteFailure, {
      eventId: booking.event._id,
      expectedRevision: booking.event.revision,
      failedAt: 1_550,
      reason: 'The provider changed the price.',
    });
    expect(failed.approvals.find((item) => item._id === oldApprovalId)).toMatchObject({
      status: 'approved',
      invalidatedAt: 1_550,
      invalidationReason: 'The provider changed the price.',
      resolution: { kind: 'approved' },
    });
    const routeFailureLog = await t.query(internal.events.listLog, {
      eventId: failed.event._id,
      paginationOpts: { cursor: null, numItems: 20 },
    });
    const routeFailureRevision = routeFailureLog.page.find(
      (entry) => entry.revision === failed.event.revision,
    );
    expect(routeFailureRevision?.beforeState).toEqual({
      revision: booking.event.revision,
      phase: 'booking',
      researchGeneration: booking.event.researchGeneration,
      researchStartedAt: booking.event.researchStartedAt,
      selectedCandidateId: booking.event.selectedCandidateId,
      bookingRoute: 'instant',
      currentInquiryId: null,
      currentApprovalId: oldApprovalId,
      bookingId: null,
      nextAction: booking.event.nextAction,
      updatedAt: booking.event.updatedAt,
    });
    expect(routeFailureRevision?.afterState).toEqual({
      revision: failed.event.revision,
      phase: 'decision',
      researchGeneration: failed.event.researchGeneration,
      researchStartedAt: failed.event.researchStartedAt,
      selectedCandidateId: null,
      bookingRoute: null,
      currentInquiryId: null,
      currentApprovalId: null,
      bookingId: null,
      nextAction: failed.event.nextAction,
      updatedAt: 1_550,
    });

    const candidateId = failed.candidates[0]._id;
    const reselected = await t.mutation(internal.events.selectCandidate, {
      eventId: failed.event._id,
      candidateId,
      expectedRevision: failed.event.revision,
      selectedAt: 1_600,
      actor: { kind: 'slack_user', slackUserId: 'U1' },
    });
    const newRequest = await t.mutation(internal.events.requestBookingApproval, {
      eventId: reselected.event._id,
      expectedRevision: reselected.event.revision,
      requestId: operationId('approval-request'),
      requestedAt: 1_700,
      expiresAt: 20_000,
      action: exactAction(candidateId, 'instant'),
    });
    const newBooking = await approve(t, newRequest);
    await expect(
      t.mutation(internal.events.recordBookingConfirmation, {
        eventId: newBooking.event._id,
        approvalId: oldApprovalId,
        expectedRevision: newBooking.event.revision,
        confirmedAt: 1_800,
        evidence: evidenceFor('instant'),
      }),
    ).rejects.toThrow('current approved action');
  });

  test('logs one typed actor and detail record per revision and clears terminal next actions', async () => {
    const t = convexTest(schema, modules);
    const requested = await requestApproval(t, 'instant');
    const booking = await approve(t, requested);
    const approvalId = booking.event.currentApprovalId;
    if (approvalId === null) {
      throw new Error('Missing approved action.');
    }
    const confirmed = await t.mutation(internal.events.recordBookingConfirmation, {
      eventId: booking.event._id,
      approvalId,
      expectedRevision: booking.event.revision,
      confirmedAt: 1_600,
      evidence: evidenceFor('instant'),
    });
    const completed = await t.mutation(internal.events.complete, {
      eventId: confirmed.event._id,
      expectedRevision: confirmed.event.revision,
      completedAt: 30_000,
    });
    expect(completed.event).toMatchObject({ phase: 'completed', nextAction: null });

    const log = await t.query(internal.events.listLog, {
      eventId: completed.event._id,
      paginationOpts: { cursor: null, numItems: 20 },
    });
    expect(log.page.map((entry) => entry.revision)).toEqual([8, 7, 6, 5, 4, 3, 2, 1]);
    expect(log.page[0]).toMatchObject({
      actor: { kind: 'system' },
      details: { kind: 'event_completed', bookingId: completed.event.bookingId },
    });
    expect(log.page[0].beforeState).toEqual({
      revision: confirmed.event.revision,
      phase: 'confirmed',
      researchGeneration: confirmed.event.researchGeneration,
      researchStartedAt: confirmed.event.researchStartedAt,
      selectedCandidateId: confirmed.event.selectedCandidateId,
      bookingRoute: confirmed.event.bookingRoute,
      currentInquiryId: confirmed.event.currentInquiryId,
      currentApprovalId: confirmed.event.currentApprovalId,
      bookingId: confirmed.event.bookingId,
      nextAction: confirmed.event.nextAction,
      updatedAt: confirmed.event.updatedAt,
    });
    expect(log.page[0].afterState).toEqual({
      revision: completed.event.revision,
      phase: 'completed',
      researchGeneration: completed.event.researchGeneration,
      researchStartedAt: completed.event.researchStartedAt,
      selectedCandidateId: completed.event.selectedCandidateId,
      bookingRoute: completed.event.bookingRoute,
      currentInquiryId: completed.event.currentInquiryId,
      currentApprovalId: completed.event.currentApprovalId,
      bookingId: completed.event.bookingId,
      nextAction: null,
      updatedAt: 30_000,
    });
    expect(log.page[0]).not.toHaveProperty('summary');

    const cancellable = await ingest(t, {
      constraints: [
        {
          status: 'unknown',
          key: 'location',
          source: { kind: 'unknown' },
          value: null,
          blocking: true,
          question: 'Which city?',
          reason: 'A city is required.',
        },
      ],
    });
    const cancelled = await t.mutation(internal.events.cancel, {
      eventId: cancellable.event._id,
      expectedRevision: cancellable.event.revision,
      cancelledAt: 1_100,
      reason: 'The team cancelled the event.',
      actor: { kind: 'slack_user', slackUserId: 'U1' },
    });
    expect(cancelled.event).toMatchObject({ phase: 'cancelled', nextAction: null });
    const cancellationLog = await t.query(internal.events.listLog, {
      eventId: cancelled.event._id,
      paginationOpts: { cursor: null, numItems: 2 },
    });
    const cancellationRevision = cancellationLog.page.find(
      (entry) => entry.revision === cancelled.event.revision,
    );
    expect(cancellationRevision?.beforeState).toEqual({
      revision: cancellable.event.revision,
      phase: cancellable.event.phase,
      researchGeneration: cancellable.event.researchGeneration,
      researchStartedAt: cancellable.event.researchStartedAt,
      selectedCandidateId: cancellable.event.selectedCandidateId,
      bookingRoute: cancellable.event.bookingRoute,
      currentInquiryId: cancellable.event.currentInquiryId,
      currentApprovalId: cancellable.event.currentApprovalId,
      bookingId: cancellable.event.bookingId,
      nextAction: cancellable.event.nextAction,
      updatedAt: cancellable.event.updatedAt,
    });
    expect(cancellationRevision?.afterState).toEqual({
      revision: cancelled.event.revision,
      phase: cancelled.event.phase,
      researchGeneration: cancelled.event.researchGeneration,
      researchStartedAt: cancelled.event.researchStartedAt,
      selectedCandidateId: cancelled.event.selectedCandidateId,
      bookingRoute: cancelled.event.bookingRoute,
      currentInquiryId: cancelled.event.currentInquiryId,
      currentApprovalId: cancelled.event.currentApprovalId,
      bookingId: cancelled.event.bookingId,
      nextAction: cancelled.event.nextAction,
      updatedAt: cancelled.event.updatedAt,
    });
  });
});
