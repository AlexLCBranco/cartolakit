// CT-24: the site's public name, in this one place. The name is not chosen yet (PROJECT.md, "Open decisions"):
// when it is, change it here and every place that shows it follows. tests/present.test.tsx checks no other file
// writes it.
export const SITE_NAME = 'cartolakit';

/** The site's address as the visitor sees it in the address bar, without "https://" (shown on the board for videos). */
export const siteAddress = () => window.location.host;
