## Context

The Vue application is served as static content inside the Spring Boot JAR, and Spring MVC forwards client-side routes to the SPA entry point. The service exposes temporary transfer content by route and API, so privacy must take precedence over indexing those paths.

## Goals / Non-Goals

**Goals:**
- Make the homepage understandable to search engines and link-preview consumers before client-side JavaScript runs.
- Advertise only the homepage through crawler discovery files.
- Enforce no-index behavior at the HTTP response layer for sensitive routes.

**Non-Goals:**
- Server-side rendering, content marketing pages, keyword-targeted landing pages, or analytics integration.
- Indexing any transfer, image, or user-provided text.

## Decisions

- Put homepage title, description, canonical, and Open Graph tags in the static HTML entry point. This is available to crawlers and link-preview bots without relying on JavaScript execution; dynamic route metadata is unnecessary because those routes are excluded from indexing.
- Use a fixed canonical and sitemap origin of `https://paste.defu5.top`, the deployed public domain. An environment-driven build-time origin was considered but adds deployment configuration for a single canonical production host.
- Place `robots.txt` and `sitemap.xml` in the frontend public assets so they are served with the static application content. The sitemap contains only `/`.
- Add a server response filter for the sensitive route prefixes rather than relying on `robots.txt`. A robots disallow rule alone can prevent crawlers from seeing `noindex`; an HTTP `X-Robots-Tag` protects both HTML and JSON responses.

## Risks / Trade-offs

- [The public domain changes] → Update the static canonical URL, Open Graph URL, and sitemap before deployment.
- [Search engines may retain previously discovered transfer URLs briefly] → The response-level `noindex` header requests removal on the next crawl; do not add temporary routes to the sitemap.
- [Open Graph image is omitted] → Link previews remain text-only until a branded image asset is intentionally added.

## Migration Plan

1. Deploy the updated application image.
2. Verify the homepage response contains the canonical and sharing metadata, then verify sensitive routes contain the `X-Robots-Tag` header.
3. Add the domain to Google Search Console and submit the sitemap.
4. Roll back by deploying the prior image; no data migration is required.
