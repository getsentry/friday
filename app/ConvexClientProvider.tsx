'use client';

import { ConvexAuthProvider } from '@convex-dev/auth/react';
import { ConvexReactClient } from 'convex/react';
import { useMemo, type ReactNode } from 'react';
import { api } from '../convex/_generated/api';
import { validateConvexUrl } from './convexUrl';

function getConvexUrl() {
  return validateConvexUrl(process.env.NEXT_PUBLIC_CONVEX_URL, process.env.NODE_ENV);
}

export function ConvexClientProvider({ children }: { children: ReactNode }) {
  const convexUrl = getConvexUrl();
  const client = useMemo(() => (convexUrl ? new ConvexReactClient(convexUrl) : null), [convexUrl]);

  if (!client) {
    return (
      <main className="setup-state">
        <p className="eyebrow">Backend setup needed</p>
        <h1>Connect this Site to Convex.</h1>
        <p>
          Add a valid <code>NEXT_PUBLIC_CONVEX_URL</code> for this environment, then restart the
          app. Production requires a public HTTPS URL.
        </p>
      </main>
    );
  }

  return (
    <ConvexAuthProvider
      client={client}
      api={{
        refreshSession: api.auth.refreshSession,
        signOut: api.auth.signOut,
      }}
      ambientSignIns={[]}
    >
      {children}
    </ConvexAuthProvider>
  );
}
