# Hosting Taste Lab

Both settings apply at build time and are optional.

## Usage analytics

Analytics are off unless you turn on a provider at build time. For Vercel, run `vercel project web-analytics enable`, set `NEXT_PUBLIC_VERCEL_ANALYTICS=1` and redeploy. Both page views and feature events count toward Vercel usage. For PostHog, set `NEXT_PUBLIC_POSTHOG_KEY` and rebuild. EU projects also need `NEXT_PUBLIC_POSTHOG_HOST`. Discard client IP data in the PostHog project settings, because every web request carries an IP address.

| Sent | Never sent |
| --- | --- |
| Page views, feature use, and where a study starts, resumes and finishes | Which design or side you picked, or its brief, style or colors |
| Whether each vote was a pick, tie or skip | Model weights, inferred preferences and the profile name |
| Test hits out of decisive picks | Exports, saved sessions and challenge codes |
| Browser, operating system, device type and referrer. Vercel also estimates location from the request | Study data in cookies, or an ID stored on the device |

Visitors can turn analytics off under **Options**. Do Not Track and Global Privacy Control keep them off. The offline challenge contains no analytics. PostHog counts each page load as a new visitor. Vercel recognizes a visitor for up to a day using a hash of the request. Neither can measure longer retention.

## Search and link previews

Set `SITE_URL` to the public origin before building a hosted copy. Use an HTTP or HTTPS address without a path. The build uses it for the canonical URL, sitemap, structured data and social image. Without an origin, local builds omit absolute site links. The offline challenge asks crawlers to skip indexing. No domain or hosting account is required to play.
