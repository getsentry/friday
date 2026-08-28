import { v } from 'convex/values';
import { internalMutation } from './_generated/server';

export const createUser = internalMutation({
  args: {
    provider: v.literal('passkey'),
    providerAccountId: v.string(),
    profile: v.object({ username: v.string() }),
  },
  returns: v.id('users'),
  handler: (ctx) => ctx.db.insert('users', {}),
});
