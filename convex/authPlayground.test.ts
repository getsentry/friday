import { convexTest } from 'convex-test';
import { describe, expect, test } from 'vitest';
import { api } from './_generated/api';
import schema from './schema';

const modules = import.meta.glob(['./**/*.*s', '!./**/*.test.ts']);

function createUser(t: ReturnType<typeof convexTest>) {
  return t.run((ctx) => ctx.db.insert('users', {}));
}

describe('auth playground', () => {
  test('keeps each authenticated user in a private note namespace', async () => {
    const t = convexTest(schema, modules);
    const ownerId = await createUser(t);
    const otherId = await createUser(t);
    const owner = t.withIdentity({ subject: ownerId });
    const other = t.withIdentity({ subject: otherId });

    await owner.mutation(api.authPlayground.savePrivateNote, {
      note: 'owner note',
    });
    await other.mutation(api.authPlayground.savePrivateNote, {
      note: 'other note',
    });

    await expect(owner.query(api.authPlayground.getPrivateNote)).resolves.toMatchObject({
      note: 'owner note',
    });
    await expect(other.query(api.authPlayground.getPrivateNote)).resolves.toMatchObject({
      note: 'other note',
    });
  });

  test('rejects unauthenticated writes and hides private notes', async () => {
    const t = convexTest(schema, modules);

    await expect(
      t.mutation(api.authPlayground.savePrivateNote, { note: 'not allowed' }),
    ).rejects.toThrow('Sign in before saving a private note.');
    await expect(t.query(api.authPlayground.getPrivateNote)).resolves.toBeNull();
  });

  test('validates note bounds and updates one row per user', async () => {
    const t = convexTest(schema, modules);
    const userId = await createUser(t);
    const user = t.withIdentity({ subject: userId });

    await expect(
      user.mutation(api.authPlayground.savePrivateNote, { note: '   ' }),
    ).rejects.toThrow('The note must be between 1 and 160 characters.');
    await expect(
      user.mutation(api.authPlayground.savePrivateNote, {
        note: 'x'.repeat(161),
      }),
    ).rejects.toThrow('The note must be between 1 and 160 characters.');

    const firstId = await user.mutation(api.authPlayground.savePrivateNote, {
      note: 'first',
    });
    const updatedId = await user.mutation(api.authPlayground.savePrivateNote, {
      note: ' second ',
    });
    const rows = await t.run((ctx) => ctx.db.query('authPlayground').collect());

    expect(updatedId).toBe(firstId);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ userId, note: 'second' });
  });
});
