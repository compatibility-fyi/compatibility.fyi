import React, { type ReactNode } from 'react';

export const volunteerUrl =
  'https://github.com/compatibility-fyi/compatibility.fyi/issues/new?title=Volunteer%20to%20maintain%20compatibility.fyi&body=I%20can%20help%20with%20';

interface LayoutProps {
  children: ReactNode;
}

export function Layout({ children }: LayoutProps) {
  return (
    <>
      <header className="site-header">
        <a className="brand" href="/">
          <img alt="" aria-hidden="true" src="/icon-192.png" />
          compatibility.fyi
        </a>
        <nav aria-label="Primary">
          <a href="/docs/api/">API</a>
          <a href="https://github.com/compatibility-fyi/compatibility.fyi/blob/master/CONTRIBUTING.md">
            Contribute
          </a>
          <a href="https://github.com/compatibility-fyi/compatibility.fyi">GitHub</a>
        </nav>
      </header>
      <main>
        <aside className="maintenance-notice" aria-label="Project status">
          <strong>Maintenance mode — maintainers needed</strong>
          Compatibility data may be out of date. Without new maintainers, the website and public API
          will shut down when the compatibility.fyi domain expires.{' '}
          <a href={volunteerUrl}>Volunteer on GitHub</a>
        </aside>
        {children}
      </main>
    </>
  );
}
