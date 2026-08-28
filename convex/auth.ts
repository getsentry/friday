import { setupCore } from '@convex-dev/auth/core/setup';
import { setupUsernamePasskey } from '@convex-dev/auth/providers/passkey/setup';
import { components, internal } from './_generated/api';
import { env } from './_generated/server';

const core = setupCore({ component: components.auth });
export const { signOut, refreshSession, isAuthenticated } = core;

export const { startSignIn, startAutofillSignIn, finishSignUp, finishSignIn } =
  setupUsernamePasskey(core, {
    component: components.authPasskey,
    usernameComponent: components.authUsername,
    rpId: env.AUTH_RP_ID,
    origin: env.AUTH_ORIGIN,
    rpName: 'All Gas Workshop',
  }).attachUserCallbacks({ createUser: internal.users.createUser });
