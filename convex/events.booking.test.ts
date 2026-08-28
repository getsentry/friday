/// <reference types="vite/client" />

import { convexTest } from 'convex-test';
import { describe, expect, test } from 'vitest';
import { internal } from './_generated/api';
import schema from './schema';
import {
  type BookingRoute,
  locationConstraint,
  researchAndSelect,
  requestApproval,
  approve,
  evidenceFor,
  evidenceAt,
} from '../test/eventTestSupport';

const modules = import.meta.glob(['./**/*.*s', '!./**/*.test.ts']);

describe('event lifecycle', () => {
  test('rejects constraint changes during outreach, approval, booking, and confirmed', async () => {
    const t = convexTest(schema, modules);
    const { selected: outreach } = await researchAndSelect(t, 'inquiry');
    await expect(
      t.mutation(internal.events.updateConstraints, {
        eventId: outreach.event._id,
        expectedRevision: outreach.event.revision,
        updatedAt: 1_350,
        actor: { kind: 'agent' },
        constraints: [locationConstraint('Ottawa')],
      }),
    ).rejects.toThrow('cannot change');

    const requested = await requestApproval(t, 'instant');
    await expect(
      t.mutation(internal.events.updateConstraints, {
        eventId: requested.event._id,
        expectedRevision: requested.event.revision,
        updatedAt: 1_450,
        actor: { kind: 'agent' },
        constraints: [locationConstraint('Ottawa')],
      }),
    ).rejects.toThrow('cannot change');
    const booking = await approve(t, requested);
    await expect(
      t.mutation(internal.events.updateConstraints, {
        eventId: booking.event._id,
        expectedRevision: booking.event.revision,
        updatedAt: 1_550,
        actor: { kind: 'agent' },
        constraints: [locationConstraint('Ottawa')],
      }),
    ).rejects.toThrow('cannot change');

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
    await expect(
      t.mutation(internal.events.updateConstraints, {
        eventId: confirmed.event._id,
        expectedRevision: confirmed.event.revision,
        updatedAt: 1_650,
        actor: { kind: 'agent' },
        constraints: [locationConstraint('Ottawa')],
      }),
    ).rejects.toThrow('cannot change');
  });

  test('requires route-matched evidence for every booking route', async () => {
    for (const route of ['instant', 'inquiry', 'handoff'] satisfies BookingRoute[]) {
      const t = convexTest(schema, modules);
      const requested = await requestApproval(t, route);
      const booking = await approve(t, requested);
      const approvalId = booking.event.currentApprovalId;
      if (approvalId === null) {
        throw new Error('Missing approved action.');
      }
      if (route !== 'instant') {
        await expect(
          t.mutation(internal.events.recordBookingConfirmation, {
            eventId: booking.event._id,
            approvalId,
            expectedRevision: booking.event.revision,
            confirmedAt: 1_600,
            evidence: evidenceFor('instant'),
          }),
        ).rejects.toThrow('does not match');
      }
      if (route === 'handoff') {
        await expect(
          t.mutation(internal.events.recordBookingConfirmation, {
            eventId: booking.event._id,
            approvalId,
            expectedRevision: booking.event.revision,
            confirmedAt: 1_600,
            evidence: {
              kind: 'organizer_attestation',
              route: 'handoff',
              organizerId: 'U2',
              reference: 'Wrong organizer',
              attestedAt: 1_600,
            },
          }),
        ).rejects.toThrow('named organizer');
      }
      const confirmed = await t.mutation(internal.events.recordBookingConfirmation, {
        eventId: booking.event._id,
        approvalId,
        expectedRevision: booking.event.revision,
        confirmedAt: 1_600,
        evidence: evidenceFor(route, booking.event.currentInquiryId),
      });
      expect(confirmed.event.phase).toBe('confirmed');
      expect(confirmed.booking).toMatchObject({
        approvalId,
        route,
        action: requested.approvals.find((item) => item._id === approvalId)?.action,
      });
    }
  });

  test('rejects confirmation evidence linked to a different provider or inquiry operation', async () => {
    const t = convexTest(schema, modules);
    const instantRequested = await requestApproval(t, 'instant');
    const instantBooking = await approve(t, instantRequested);
    const instantApprovalId = instantBooking.event.currentApprovalId;
    if (instantApprovalId === null) {
      throw new Error('Missing instant approval.');
    }
    const providerEvidence = evidenceFor('instant');
    if (providerEvidence.kind !== 'provider_confirmation') {
      throw new Error('Expected provider evidence.');
    }
    await expect(
      t.mutation(internal.events.recordBookingConfirmation, {
        eventId: instantBooking.event._id,
        approvalId: instantApprovalId,
        expectedRevision: instantBooking.event.revision,
        confirmedAt: 1_600,
        evidence: { ...providerEvidence, provider: 'Different Provider' },
      }),
    ).rejects.toThrow('provider operation');
    await expect(
      t.mutation(internal.events.recordBookingConfirmation, {
        eventId: instantBooking.event._id,
        approvalId: instantApprovalId,
        expectedRevision: instantBooking.event.revision,
        confirmedAt: 1_600,
        evidence: { ...providerEvidence, actionUrl: 'https://example.com/different-action' },
      }),
    ).rejects.toThrow('provider operation');

    const inquiryRequested = await requestApproval(t, 'inquiry');
    const inquiryBooking = await approve(t, inquiryRequested);
    const inquiryApprovalId = inquiryBooking.event.currentApprovalId;
    const inquiryId = inquiryBooking.event.currentInquiryId;
    if (inquiryApprovalId === null || inquiryId === null) {
      throw new Error('Missing inquiry approval operation.');
    }
    const otherInquiry = await requestApproval(t, 'inquiry');
    if (otherInquiry.event.currentInquiryId === null) {
      throw new Error('Missing other inquiry.');
    }
    const inquiryEvidence = evidenceFor('inquiry', inquiryId);
    if (inquiryEvidence.kind !== 'vendor_email_confirmation') {
      throw new Error('Expected vendor evidence.');
    }
    for (const evidence of [
      { ...inquiryEvidence, inquiryId: otherInquiry.event.currentInquiryId },
      { ...inquiryEvidence, agentMailThreadId: 'different-thread' },
      { ...inquiryEvidence, vendorEmail: 'other@venue.example' },
    ]) {
      await expect(
        t.mutation(internal.events.recordBookingConfirmation, {
          eventId: inquiryBooking.event._id,
          approvalId: inquiryApprovalId,
          expectedRevision: inquiryBooking.event.revision,
          confirmedAt: 1_600,
          evidence,
        }),
      ).rejects.toThrow('inquiry operation');
    }
  });

  test('requires approval before evidence and evidence before confirmation for every route', async () => {
    for (const route of ['instant', 'inquiry', 'handoff'] satisfies BookingRoute[]) {
      const t = convexTest(schema, modules);
      const requested = await requestApproval(t, route);
      const booking = await approve(t, requested);
      const approvalId = booking.event.currentApprovalId;
      if (approvalId === null) {
        throw new Error('Missing approved action.');
      }
      await expect(
        t.mutation(internal.events.recordBookingConfirmation, {
          eventId: booking.event._id,
          approvalId,
          expectedRevision: booking.event.revision,
          confirmedAt: 1_600,
          evidence: evidenceAt(route, 1_499, booking.event.currentInquiryId),
        }),
      ).rejects.toThrow('predate approval');
      await expect(
        t.mutation(internal.events.recordBookingConfirmation, {
          eventId: booking.event._id,
          approvalId,
          expectedRevision: booking.event.revision,
          confirmedAt: 1_599,
          evidence: evidenceAt(route, 1_600, booking.event.currentInquiryId),
        }),
      ).rejects.toThrow('predate its evidence');
    }
  });

  test('makes identical confirmation retries idempotent and rejects conflicting evidence', async () => {
    const t = convexTest(schema, modules);
    const requested = await requestApproval(t, 'instant');
    const booking = await approve(t, requested);
    const approvalId = booking.event.currentApprovalId;
    if (approvalId === null) {
      throw new Error('Missing approved action.');
    }
    const evidence = evidenceFor('instant');
    const confirmed = await t.mutation(internal.events.recordBookingConfirmation, {
      eventId: booking.event._id,
      approvalId,
      expectedRevision: booking.event.revision,
      confirmedAt: 1_600,
      evidence,
    });
    const retried = await t.mutation(internal.events.recordBookingConfirmation, {
      eventId: booking.event._id,
      approvalId,
      expectedRevision: booking.event.revision,
      confirmedAt: 1_600,
      evidence,
    });
    expect(retried.event.revision).toBe(confirmed.event.revision);
    expect(retried.event.bookingId).toBe(confirmed.booking?._id);

    await expect(
      t.mutation(internal.events.recordBookingConfirmation, {
        eventId: booking.event._id,
        approvalId,
        expectedRevision: booking.event.revision,
        confirmedAt: 1_601,
        evidence,
      }),
    ).rejects.toThrow('different confirmation');

    await expect(
      t.mutation(internal.events.recordBookingConfirmation, {
        eventId: booking.event._id,
        approvalId,
        expectedRevision: booking.event.revision,
        confirmedAt: 1_600,
        evidence: {
          kind: 'provider_confirmation',
          route: 'instant',
          provider: 'OpenTable',
          actionUrl: 'https://example.com/reserve',
          confirmationReference: 'OT-999',
          sourceUrl: 'https://example.com/confirmation/OT-999',
          receivedAt: 1_600,
        },
      }),
    ).rejects.toThrow('different confirmation');
  });
});
