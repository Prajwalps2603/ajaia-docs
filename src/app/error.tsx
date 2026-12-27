"use client";

export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <main className="login">
      <h1>Something went wrong</h1>
      <p>The page couldn&apos;t be loaded. Your saved documents are not affected.</p>
      <button className="button primary" onClick={reset}>Try again</button>
    </main>
  );
}
