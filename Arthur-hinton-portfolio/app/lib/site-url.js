/* The site's public address, used for canonical links, the sitemap and
   share cards. Set NEXT_PUBLIC_SITE_URL to the real domain; on Vercel it
   falls back to the project's production domain automatically. */
export const siteUrl = (
  process.env.NEXT_PUBLIC_SITE_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : "http://localhost:3123")
).replace(/\/$/, "");
