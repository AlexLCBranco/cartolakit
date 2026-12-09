// The site's version in the page's bottom-right corner ("v0.1.0"), so the live site can be checked against the latest
// push; the commit and build time are in its tooltip.

import { whenText } from './format';

export function SiteVersion({ version, commit, builtAt }: { version: string; commit: string; builtAt: string }) {
  const built = Number.isNaN(Date.parse(builtAt)) ? '' : `, feita em ${whenText(builtAt)}`;
  return (
    <div className="site-version" data-testid="site-version" title={`Versão ${version} · código ${commit}${built}`}>
      v{version}
    </div>
  );
}
