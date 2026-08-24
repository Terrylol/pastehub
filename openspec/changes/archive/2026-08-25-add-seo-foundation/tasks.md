## 1. Homepage discovery metadata

- [x] 1.1 Add descriptive title, description, canonical, and Open Graph website metadata to the static homepage entry point.
- [x] 1.2 Add `robots.txt` and a homepage-only `sitemap.xml` as frontend public assets.

## 2. Temporary-content indexing protection

- [x] 2.1 Add response-level no-index headers for temporary page and API routes.
- [x] 2.2 Add automated tests that verify public homepage metadata and no-index headers on sensitive routes.

## 3. Validation and delivery

- [x] 3.1 Run frontend and backend test/build validation, then verify generated crawler files and headers.
- [x] 3.2 Document the Search Console sitemap submission and deployment verification steps.
