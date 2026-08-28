import { v } from 'convex/values';
import { mutation, query } from './_generated/server';
import schema from './schema';

export const get = query({
  args: {},
  returns: v.union(schema.doc('workspaceState'), v.null()),
  handler: (ctx) =>
    ctx.db
      .query('workspaceState')
      .withIndex('by_key', (q) => q.eq('key', 'primary'))
      .unique(),
});

export const initialize = mutation({
  args: {},
  returns: v.id('workspaceState'),
  handler: async (ctx) => {
    const existing = await ctx.db
      .query('workspaceState')
      .withIndex('by_key', (q) => q.eq('key', 'primary'))
      .unique();

    if (existing) {
      return existing._id;
    }

    return await ctx.db.insert('workspaceState', {
      key: 'primary',
      stage: 'scaffolded',
      createdAt: Date.now(),
    });
  },
});
