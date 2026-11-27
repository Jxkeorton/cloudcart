/**
 * The public address of the site. On Azure this is the SITE_URL App Setting.
 * It is needed because a self-hosted Next.js server does not know its own public address.
 */
export const siteUrl = process.env.SITE_URL || 'http://localhost:3000'
