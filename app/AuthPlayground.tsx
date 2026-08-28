'use client';

import {
  Authenticated,
  AuthLoading,
  Unauthenticated,
  useAuthActions,
} from '@convex-dev/auth/react';
import { type PasskeySignInResult, usePasskey } from '@convex-dev/auth/providers/passkey/react';
import { useMutation, useQuery } from 'convex/react';
import { useState, type FormEvent } from 'react';
import { api } from '../convex/_generated/api';

export function AuthPlayground() {
  return (
    <section className="auth-playground" aria-labelledby="auth-playground-title">
      <div className="auth-intro">
        <p className="eyebrow">Auth v2 alpha</p>
        <h2 id="auth-playground-title">A passkey, then private state.</h2>
        <p>
          Enter a new username to create an account, or an existing username to sign in. The browser
          stores the passkey; this app never receives a password.
        </p>
      </div>

      <div className="auth-panel">
        <AuthLoading>
          <p className="auth-loading" role="status">
            Checking your session…
          </p>
        </AuthLoading>
        <Unauthenticated>
          <PasskeyForm />
        </Unauthenticated>
        <Authenticated>
          <PrivateNote />
        </Authenticated>
      </div>
    </section>
  );
}

function PasskeyForm() {
  const { signIn, pending } = usePasskey(
    {
      startSignIn: api.auth.startSignIn,
      startAutofillSignIn: api.auth.startAutofillSignIn,
      finishSignIn: api.auth.finishSignIn,
      finishSignUp: api.auth.finishSignUp,
    },
    { autofill: false },
  );
  const [username, setUsername] = useState('');
  const [error, setError] = useState<string | null>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    const result = await signIn({ username });
    if (!result.success) {
      setError(passkeyErrorMessage(result.userError));
    }
  }

  return (
    <form onSubmit={submit}>
      <label htmlFor="passkey-username">Username</label>
      <input
        id="passkey-username"
        type="text"
        value={username}
        onChange={(event) => setUsername(event.target.value)}
        autoComplete="username"
        required
        disabled={pending}
      />
      <p className="field-help">
        New username: create a passkey. Existing username: use its passkey.
      </p>
      {error ? (
        <p className="auth-error" role="alert">
          {error}
        </p>
      ) : null}
      <button type="submit" disabled={pending}>
        {pending ? 'Waiting for your passkey…' : 'Continue with a passkey'}
      </button>
    </form>
  );
}

function PrivateNote() {
  const savedNote = useQuery(api.authPlayground.getPrivateNote);
  const savePrivateNote = useMutation(api.authPlayground.savePrivateNote);
  const { signOut } = useAuthActions();
  const [draft, setDraft] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const note = draft ?? savedNote?.note ?? 'My private Auth v2 note';

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStatus(null);

    try {
      await savePrivateNote({ note });
      setDraft(note.trim());
      setStatus('Saved privately to your user account.');
    } catch {
      setStatus('The note could not be saved.');
    }
  }

  return (
    <form onSubmit={save}>
      <div className="signed-in-row">
        <span className="status ready">authenticated</span>
        <button className="text-button" type="button" onClick={() => signOut()}>
          Sign out
        </button>
      </div>
      <label htmlFor="private-note">Private note</label>
      <textarea
        id="private-note"
        value={note}
        onChange={(event) => setDraft(event.target.value)}
        maxLength={160}
        rows={4}
        required
      />
      <div className="note-actions">
        <span>{note.trim().length}/160</span>
        <button
          type="submit"
          disabled={savedNote === undefined || note.trim().length < 1 || note.trim().length > 160}
        >
          Save private note
        </button>
      </div>
      {status ? (
        <p className="save-status" aria-live="polite">
          {status}
        </p>
      ) : null}
    </form>
  );
}

function passkeyErrorMessage(
  userError: Extract<PasskeySignInResult, { success: false }>['userError'],
) {
  switch (userError.error) {
    case 'USERNAME_TOO_SHORT':
      return `The username must be at least ${userError.minimumLength} characters.`;
    case 'USERNAME_HAS_SURROUNDING_WHITESPACE':
    case 'USERNAME_HAS_INVALID_CHARACTERS':
    case 'USERNAME_TAKEN':
      return usernameErrorMessage(userError.error);
    default:
      return passkeyCeremonyErrorMessage(userError);
  }
}

function usernameErrorMessage(
  error:
    | 'USERNAME_HAS_SURROUNDING_WHITESPACE'
    | 'USERNAME_HAS_INVALID_CHARACTERS'
    | 'USERNAME_TAKEN',
) {
  switch (error) {
    case 'USERNAME_HAS_SURROUNDING_WHITESPACE':
      return "The username can't start or end with whitespace.";
    case 'USERNAME_HAS_INVALID_CHARACTERS':
      return "The username contains characters that aren't allowed.";
    case 'USERNAME_TAKEN':
      return 'That username was just taken. Try another one.';
  }
}

function passkeyCeremonyErrorMessage(
  userError: Exclude<
    Extract<PasskeySignInResult, { success: false }>['userError'],
    {
      error:
        | 'USERNAME_TOO_SHORT'
        | 'USERNAME_HAS_SURROUNDING_WHITESPACE'
        | 'USERNAME_HAS_INVALID_CHARACTERS'
        | 'USERNAME_TAKEN';
    }
  >,
) {
  switch (userError.error) {
    case 'CHALLENGE_EXPIRED':
      return 'The sign-in attempt took too long. Try again.';
    case 'VERIFICATION_FAILED':
      return 'The passkey could not be verified. Try again.';
    case 'UNKNOWN_CREDENTIAL':
      return 'This passkey is not registered here.';
    case 'CEREMONY_ABORTED':
      return 'Passkey sign-in was cancelled.';
    case 'WEBAUTHN_UNSUPPORTED':
      return 'This browser or page context does not support passkeys.';
    case 'OTHER_ERROR':
      return 'Something went wrong. Try again.';
    default:
      userError satisfies never;
      return 'Unknown passkey error.';
  }
}
