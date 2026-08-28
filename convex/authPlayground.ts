import { getAuthUserId } from '@convex-dev/auth/core';
import { ConvexError, v } from 'convex/values';
import { mutation, query } from './_generated/server';

const privateNote = v.object({
  note: v.string(),
  updatedAt: v.number(),
});

export const getPrivateNote = query({
  args: {},
  returns: v.union(privateNote, v.null()),
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (userId === null) {
      return null;
    }

    const note = await ctx.db
      .query('authPlayground')
      .withIndex('by_userId', (q) => q.eq('userId', userId))
      .unique();

    return note ? { note: note.note, updatedAt: note.updatedAt } : null;
  },
});

export const savePrivateNote = mutation({
  args: { note: v.string() },
  returns: v.id('authPlayground'),
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (userId === null) {
      throw new ConvexError('Sign in before saving a private note.');
    }

    const note = args.note.trim();
    if (note.length < 1 || note.length > 160) {
      throw new ConvexError('The note must be between 1 and 160 characters.');
    }

    const existing = await ctx.db
      .query('authPlayground')
      .withIndex('by_userId', (q) => q.eq('userId', userId))
      .unique();

    if (existing) {
      await ctx.db.patch('authPlayground', existing._id, {
        note,
        updatedAt: Date.now(),
      });
      return existing._id;
    }

    return await ctx.db.insert('authPlayground', {
      userId,
      note,
      updatedAt: Date.now(),
    });
  },
});
