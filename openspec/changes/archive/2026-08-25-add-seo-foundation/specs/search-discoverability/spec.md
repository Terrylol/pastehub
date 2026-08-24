## Purpose

Make PasteHub's public homepage discoverable in search and share previews while preventing temporary user content from appearing in search results.

## ADDED Requirements

### Requirement: Public homepage metadata
The system SHALL provide the public homepage with a descriptive title, meta description, canonical URL, and Open Graph website metadata that identify PasteHub as a 10-minute temporary clipboard.

#### Scenario: Crawler retrieves the homepage
- **WHEN** a crawler retrieves the homepage HTML
- **THEN** it receives the descriptive metadata and a canonical URL for the public homepage

### Requirement: Crawl discovery files
The system SHALL publish a robots policy and sitemap that identify the public homepage as the sole indexable URL supplied by the application.

#### Scenario: Crawler discovers the sitemap
- **WHEN** a crawler retrieves the robots policy
- **THEN** it receives the sitemap location

#### Scenario: Crawler reads the sitemap
- **WHEN** a crawler retrieves the sitemap
- **THEN** the sitemap lists the public homepage and no temporary transfer, creation-result, expiry, API, or object-storage URL

### Requirement: Temporary content indexing protection
The system SHALL return `X-Robots-Tag: noindex, nofollow, nosnippet` for temporary transfer pages, creation-result pages, expiry pages, and API responses.

#### Scenario: Crawler retrieves a transfer page
- **WHEN** a crawler retrieves a URL under `/t/` or `/created/`
- **THEN** the response includes `X-Robots-Tag: noindex, nofollow, nosnippet`

#### Scenario: Crawler retrieves an API response
- **WHEN** a crawler retrieves a URL under `/api/`
- **THEN** the response includes `X-Robots-Tag: noindex, nofollow, nosnippet`
