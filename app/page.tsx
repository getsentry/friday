'use client';

import { GithubLogoIcon as GitHubLogoIcon } from '@phosphor-icons/react/dist/ssr';
import { useMutation, useQuery } from 'convex/react';
import Image from 'next/image';
import { useState } from 'react';
import { api } from '../convex/_generated/api';
import { AuthPlayground } from './AuthPlayground';

const sponsorStack = [
  { name: 'Convex', role: 'backend and live state', state: 'connected' },
  { name: 'OpenAI', role: 'product intelligence', state: 'next' },
  { name: 'Firecrawl', role: 'fresh web context', state: 'installed' },
  { name: 'AgentMail', role: 'durable agent inbox', state: 'mounted' },
] as const;

export default function Home() {
  const workspace = useQuery(api.workspace.get);
  const initialize = useMutation(api.workspace.initialize);
  const [isInitializing, setIsInitializing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function initializeWorkspace() {
    setIsInitializing(true);
    setError(null);
    try {
      await initialize({});
    } catch {
      setError('Convex could not initialize the workspace. Try again.');
    } finally {
      setIsInitializing(false);
    }
  }

  const isReady = workspace !== undefined && workspace !== null;
  return (
    <main className="shell">
      <FoundationHero
        isChecking={workspace === undefined}
        isReady={isReady}
        isInitializing={isInitializing}
        error={error}
        onInitialize={initializeWorkspace}
      />
      <BuildBrief />
      <AuthPlayground />
      <SponsorStack />
      <BuiltWithFooter />
    </main>
  );
}

type FoundationHeroProps = {
  isChecking: boolean;
  isReady: boolean;
  isInitializing: boolean;
  error: string | null;
  onInitialize: () => Promise<void>;
};

function FoundationHero(props: FoundationHeroProps) {
  const { isChecking, isReady, isInitializing, error, onInitialize } = props;
  const buttonText = isChecking
    ? 'Checking Convex…'
    : isReady
      ? 'Workspace initialized'
      : isInitializing
        ? 'Initializing…'
        : 'Initialize workspace';
  const statusText = isChecking ? 'checking' : isReady ? 'live' : 'ready to initialize';
  return (
    <section className="hero">
      <div className="hero-copy">
        <p className="eyebrow">Convex All Gas Hackathon · 2026</p>
        <h1>The workshop is ready. Now we pick the problem.</h1>
        <p className="lede">
          A clean ChatGPT Site and a reactive Convex backend are in place. The sponsor packages and
          configuration seams are ready. The next commit should turn this foundation into an
          everyday tool someone would use this week.
        </p>
        <div className="actions">
          <button
            type="button"
            onClick={onInitialize}
            disabled={isInitializing || isChecking || isReady}
          >
            {buttonText}
          </button>
          <a href="#brief">Review the build brief</a>
        </div>
        {error ? <p className="error-message">{error}</p> : null}
      </div>
      <aside className="signal-card" aria-label="Foundation status">
        <div className="signal-header">
          <span>Foundation</span>
          <span className={isReady ? 'status ready' : 'status'}>{statusText}</span>
        </div>
        <ol>
          <StatusItem number="01" title="Durable backend">
            Validated schema, query, and idempotent mutation.
          </StatusItem>
          <StatusItem number="02" title="Reactive client">
            This status changes from Convex without a refresh.
          </StatusItem>
          <StatusItem number="03" title="Submission trail">
            The public build log is ready at the repository root.
          </StatusItem>
        </ol>
      </aside>
    </section>
  );
}

function StatusItem(props: { number: string; title: string; children: React.ReactNode }) {
  return (
    <li>
      <span>{props.number}</span>
      <div>
        <strong>{props.title}</strong>
        <p>{props.children}</p>
      </div>
    </li>
  );
}

function BuildBrief() {
  return (
    <section className="brief" id="brief">
      <div>
        <p className="eyebrow">The judging signal</p>
        <h2>Useful first. Integrated for real.</h2>
      </div>
      <p>
        The strongest direction is an everyday app with deep Convex use, live updates, and sponsor
        services that perform visible product work. The final build must be public, easy to test,
        and easy to explain in less than three minutes.
      </p>
    </section>
  );
}

function SponsorStack() {
  return (
    <section className="stack-grid" aria-label="Hackathon stack">
      {sponsorStack.map((item, index) => (
        <article key={item.name}>
          <span className="stack-number">0{index + 1}</span>
          <h2>{item.name}</h2>
          <p>{item.role}</p>
          <span className="stack-state">{item.state}</span>
        </article>
      ))}
    </section>
  );
}

function BuiltWithFooter() {
  return (
    <footer data-built-with-chatgpt-convex aria-label="Built with ChatGPT Sites and Convex">
      <span>Built with</span>
      <a
        href="https://learn.chatgpt.com/docs/sites?surface=app"
        target="_blank"
        rel="noreferrer noopener"
      >
        ChatGPT Sites
      </a>
      <span aria-hidden="true">+</span>
      <a
        className="convex-link"
        href="https://www.convex.dev/"
        target="_blank"
        rel="noreferrer noopener"
        aria-label="Visit Convex"
      >
        <Image
          className="convex-logo convex-logo-light"
          src="/built-with/convex-color.svg"
          alt="Convex"
          width={69}
          height={16}
        />
        <Image
          className="convex-logo convex-logo-dark"
          src="/built-with/convex-white.svg"
          alt=""
          width={69}
          height={16}
        />
      </a>
      <a
        className="skill-link"
        href="https://github.com/get-convex/Codex-Sites-Convex-Backend-Skill"
        target="_blank"
        rel="noreferrer noopener"
      >
        <GitHubLogoIcon aria-hidden="true" />
        <span>ChatGPT Sites + Convex Backend Skill</span>
      </a>
    </footer>
  );
}
