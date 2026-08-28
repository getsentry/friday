/// <reference types="vite/client" />

import { convexTest } from 'convex-test';
import { describe, expect, test } from 'vitest';
import { internal } from './_generated/api';
import schema from './schema';
import {
  type ConstraintInput,
  agentMailThreadId,
  vendorEmail,
  explicitSource,
  baseConstraints,
  researchAndSelect,
  exactAction,
  requestApproval,
  requestApprovalFor,
  approve,
  operationId,
} from '../test/eventTestSupport';

const modules = import.meta.glob(['./**/*.*s', '!./**/*.test.ts']);

describe('event lifecycle', () => {
  test('requires immutable vendor inquiry terms before inquiry approval', async () => {
    const t = convexTest(schema, modules);
    const { selected, candidate: selectedCandidate } = await researchAndSelect(t, 'inquiry');
    const action = exactAction(selectedCandidate._id, 'inquiry');
    await expect(
      t.mutation(internal.events.requestBookingApproval, {
        eventId: selected.event._id,
        expectedRevision: selected.event.revision,
        requestId: operationId('approval-request'),
        requestedAt: 1_400,
        expiresAt: 20_000,
        action,
      }),
    ).rejects.toThrow('inquiry terms');

    const recorded = await t.mutation(internal.events.recordVendorInquiryTerms, {
      eventId: selected.event._id,
      expectedRevision: selected.event.revision,
      action,
      outboundMessageId: 'slack-out-1',
      inboundMessageId: 'email-in-1',
      agentMailThreadId,
      vendorEmail,
      sentAt: 1_350,
      receivedAt: 1_375,
    });
    expect(recorded.event).toMatchObject({
      phase: 'outreach',
      currentInquiryId: recorded.currentInquiry?._id,
      nextAction: { owner: 'agent', kind: 'prepare_booking_approval' },
    });
    expect(recorded.currentInquiry).toMatchObject({
      action: { ...action, currency: 'CAD' },
      outboundMessageId: 'slack-out-1',
      inboundMessageId: 'email-in-1',
      agentMailThreadId,
      vendorEmail,
      sentAt: 1_350,
      receivedAt: 1_375,
      createdAt: 1_375,
    });
    const requested = await t.mutation(internal.events.requestBookingApproval, {
      eventId: recorded.event._id,
      expectedRevision: recorded.event.revision,
      requestId: operationId('approval-request'),
      requestedAt: 1_400,
      expiresAt: 20_000,
      action,
    });
    expect(requested.event.phase).toBe('approval');
  });

  test('makes exact vendor inquiry redelivery idempotent after the event moves on', async () => {
    const t = convexTest(schema, modules);
    const { selected, candidate: selectedCandidate } = await researchAndSelect(t, 'inquiry');
    const inquiry = {
      eventId: selected.event._id,
      expectedRevision: selected.event.revision,
      action: exactAction(selectedCandidate._id, 'inquiry'),
      outboundMessageId: 'slack-out-redelivery',
      inboundMessageId: 'email-in-redelivery',
      agentMailThreadId,
      vendorEmail,
      sentAt: 1_350,
      receivedAt: 1_375,
    };
    const recorded = await t.mutation(internal.events.recordVendorInquiryTerms, inquiry);
    const requested = await t.mutation(internal.events.requestBookingApproval, {
      eventId: recorded.event._id,
      expectedRevision: recorded.event.revision,
      requestId: operationId('approval-request'),
      requestedAt: 1_400,
      expiresAt: 20_000,
      action: inquiry.action,
    });
    const replayed = await t.mutation(internal.events.recordVendorInquiryTerms, inquiry);
    expect(replayed.event).toMatchObject({
      phase: 'approval',
      revision: requested.event.revision,
      currentInquiryId: recorded.currentInquiry?._id,
    });
    const inquiries = await t.run((ctx) =>
      ctx.db
        .query('eventInquiries')
        .withIndex('by_eventId_and_inboundMessageId', (query) =>
          query.eq('eventId', selected.event._id).eq('inboundMessageId', inquiry.inboundMessageId),
        )
        .take(2),
    );
    expect(inquiries).toHaveLength(1);
    await expect(
      t.mutation(internal.events.recordVendorInquiryTerms, {
        ...inquiry,
        outboundMessageId: 'different-outbound',
      }),
    ).rejects.toThrow('different vendor inquiry');
  });

  test('blocks approval actions that conflict with headcount or budget constraints', async () => {
    const headcountTest = convexTest(schema, modules);
    const { selected: headcountSelected, candidate: headcountCandidate } =
      await researchAndSelect(headcountTest);
    await expect(
      headcountTest.mutation(internal.events.requestBookingApproval, {
        eventId: headcountSelected.event._id,
        expectedRevision: headcountSelected.event.revision,
        requestId: operationId('approval-request'),
        requestedAt: 1_400,
        expiresAt: 20_000,
        action: { ...exactAction(headcountCandidate._id, 'instant'), headcount: 7 },
      }),
    ).rejects.toThrow('headcount');

    const budgetTest = convexTest(schema, modules);
    const budget: ConstraintInput = {
      status: 'known',
      key: 'budget',
      source: explicitSource(),
      value: { kind: 'budget', amountMinor: 80_000, currency: 'cad' },
    };
    const { selected: budgetSelected, candidate: budgetCandidate } = await researchAndSelect(
      budgetTest,
      'instant',
      [...baseConstraints(), budget],
    );
    await expect(
      budgetTest.mutation(internal.events.requestBookingApproval, {
        eventId: budgetSelected.event._id,
        expectedRevision: budgetSelected.event.revision,
        requestId: operationId('approval-request'),
        requestedAt: 1_400,
        expiresAt: 20_000,
        action: exactAction(budgetCandidate._id, 'instant'),
      }),
    ).rejects.toThrow('budget');
  });

  test('blocks approval when the local reservation start is outside the time window', async () => {
    const t = convexTest(schema, modules);
    const timeWindow: ConstraintInput = {
      status: 'known',
      key: 'timeWindow',
      source: explicitSource(),
      value: {
        kind: 'time_window',
        startMinutes: 10 * 60,
        endMinutes: 11 * 60,
        timeZone: 'America/Toronto',
      },
    };
    const { selected, candidate: selectedCandidate } = await researchAndSelect(t, 'instant', [
      ...baseConstraints(),
      timeWindow,
    ]);
    await expect(
      t.mutation(internal.events.requestBookingApproval, {
        eventId: selected.event._id,
        expectedRevision: selected.event.revision,
        requestId: operationId('approval-request'),
        requestedAt: 1_400,
        expiresAt: 20_000,
        action: exactAction(selectedCandidate._id, 'instant'),
      }),
    ).rejects.toThrow('time window');
  });

  test('makes approval request and resolution delivery exactly idempotent', async () => {
    const t = convexTest(schema, modules);
    const { selected, candidate: selectedCandidate } = await researchAndSelect(t, 'instant');
    const request = {
      eventId: selected.event._id,
      expectedRevision: selected.event.revision,
      requestId: 'approval-request-redelivery',
      requestedAt: 1_400,
      expiresAt: 20_000,
      action: exactAction(selectedCandidate._id, 'instant'),
    };
    const requested = await t.mutation(internal.events.requestBookingApproval, request);
    const requestReplay = await t.mutation(internal.events.requestBookingApproval, request);
    expect(requestReplay.event.revision).toBe(requested.event.revision);
    expect(requestReplay.event.currentApprovalId).toBe(requested.event.currentApprovalId);
    await expect(
      t.mutation(internal.events.requestBookingApproval, {
        ...request,
        expiresAt: 21_000,
      }),
    ).rejects.toThrow('different approval request');

    const approvalId = requested.event.currentApprovalId;
    if (approvalId === null) {
      throw new Error('Missing approval.');
    }
    const resolution = {
      eventId: requested.event._id,
      approvalId,
      expectedRevision: requested.event.revision,
      organizerId: 'U1',
      interactionId: 'approval-interaction-redelivery',
      resolution: 'approved' as const,
      resolvedAt: 1_500,
    };
    const booking = await t.mutation(internal.events.resolveBookingApproval, resolution);
    const resolutionReplay = await t.mutation(internal.events.resolveBookingApproval, resolution);
    expect(resolutionReplay.event.revision).toBe(booking.event.revision);
    expect(resolutionReplay.event.phase).toBe('booking');
    await expect(
      t.mutation(internal.events.resolveBookingApproval, {
        ...resolution,
        resolvedAt: 1_501,
      }),
    ).rejects.toThrow('different approval resolution');
  });

  test('stores one current immutable exact approval and only the named organizer can resolve it', async () => {
    const t = convexTest(schema, modules);
    const { selected, candidate: selectedCandidate } = await researchAndSelect(t, 'instant');
    await expect(
      t.mutation(internal.events.requestBookingApproval, {
        eventId: selected.event._id,
        expectedRevision: selected.event.revision,
        requestId: operationId('approval-request'),
        requestedAt: 1_400,
        expiresAt: 20_000,
        action: { ...exactAction(selectedCandidate._id, 'instant'), provider: 'Resy' },
      }),
    ).rejects.toThrow('match the current selected candidate');
    await expect(
      t.mutation(internal.events.requestBookingApproval, {
        eventId: selected.event._id,
        expectedRevision: selected.event.revision,
        requestId: operationId('approval-request'),
        requestedAt: 1_400,
        expiresAt: 20_000,
        action: { ...exactAction(selectedCandidate._id, 'instant'), actionUrl: null },
      }),
    ).rejects.toThrow('action URL');
    const requested = await requestApprovalFor(t, selected, selectedCandidate._id, 'instant');
    const approvalId = requested.event.currentApprovalId;
    if (approvalId === null) {
      throw new Error('Missing approval.');
    }
    const approval = requested.approvals.find((item) => item._id === approvalId);
    expect(approval).toMatchObject({
      eventRevisionAtRequest: requested.event.revision,
      requiredApproverId: 'U1',
      status: 'pending',
      resolution: null,
      action: {
        timeZone: 'America/Toronto',
        currency: 'CAD',
        totalAmountMinor: 94_000,
        depositAmountMinor: 0,
        actionUrl: 'https://example.com/reserve',
      },
    });
    await expect(
      t.mutation(internal.events.resolveBookingApproval, {
        eventId: requested.event._id,
        approvalId,
        expectedRevision: requested.event.revision,
        organizerId: 'U2',
        interactionId: operationId('approval-interaction'),
        resolution: 'approved',
        resolvedAt: 1_500,
      }),
    ).rejects.toThrow('named organizer');

    const rejected = await t.mutation(internal.events.resolveBookingApproval, {
      eventId: requested.event._id,
      approvalId,
      expectedRevision: requested.event.revision,
      organizerId: 'U1',
      interactionId: operationId('approval-interaction'),
      resolution: 'rejected',
      resolvedAt: 1_500,
    });
    expect(rejected.event).toMatchObject({
      phase: 'decision',
      selectedCandidateId: selectedCandidate._id,
      bookingRoute: 'instant',
      currentInquiryId: null,
      currentApprovalId: null,
      nextAction: { owner: 'agent', kind: 'prepare_booking_approval' },
    });
    expect(rejected.approvals.find((item) => item._id === approvalId)?.resolution).toMatchObject({
      kind: 'rejected',
      resolvedAt: 1_500,
      resolvedBy: 'U1',
    });

    const newRequest = await t.mutation(internal.events.requestBookingApproval, {
      eventId: rejected.event._id,
      expectedRevision: rejected.event.revision,
      requestId: operationId('approval-request'),
      requestedAt: 1_600,
      expiresAt: 20_000,
      action: approval?.action ?? exactAction(rejected.candidates[0]._id, 'instant'),
    });
    await expect(
      t.mutation(internal.events.resolveBookingApproval, {
        eventId: newRequest.event._id,
        approvalId,
        expectedRevision: newRequest.event.revision,
        organizerId: 'U1',
        interactionId: operationId('approval-interaction'),
        resolution: 'approved',
        resolvedAt: 1_700,
      }),
    ).rejects.toThrow('different approval resolution');
  });

  test('expires late approval and assigns a handoff booking to the organizer', async () => {
    const t = convexTest(schema, modules);
    const expiring = await requestApproval(t, 'inquiry');
    const expiringId = expiring.event.currentApprovalId;
    if (expiringId === null) {
      throw new Error('Missing expiring approval.');
    }
    const expiredResolution = {
      eventId: expiring.event._id,
      approvalId: expiringId,
      expectedRevision: expiring.event.revision,
      organizerId: 'U1',
      interactionId: operationId('approval-interaction'),
      resolution: 'approved' as const,
      resolvedAt: 20_001,
    };
    const expired = await t.mutation(internal.events.resolveBookingApproval, expiredResolution);
    expect(expired.event).toMatchObject({
      phase: 'decision',
      selectedCandidateId: null,
      bookingRoute: null,
      currentInquiryId: null,
      currentApprovalId: null,
      nextAction: { owner: 'team', kind: 'select_candidate' },
    });
    expect(expired.approvals.find((item) => item._id === expiringId)?.status).toBe('expired');
    expect(expired.approvals.find((item) => item._id === expiringId)?.resolution).toMatchObject({
      kind: 'expired',
      requestedDecision: 'approved',
      interactionId: expiredResolution.interactionId,
    });
    const expiredReplay = await t.mutation(
      internal.events.resolveBookingApproval,
      expiredResolution,
    );
    expect(expiredReplay.event.revision).toBe(expired.event.revision);
    await expect(
      t.mutation(internal.events.resolveBookingApproval, {
        ...expiredResolution,
        resolution: 'rejected',
      }),
    ).rejects.toThrow('different approval resolution');

    const handoffRequested = await requestApproval(t, 'handoff');
    const handoffBooking = await approve(t, handoffRequested);
    expect(handoffBooking.event).toMatchObject({
      phase: 'booking',
      nextAction: { owner: 'organizer', kind: 'complete_booking' },
    });
  });
});
