## Why

PasteHub's public homepage lacks the metadata and crawl-discovery files that help users find it through search and understand shared links. At the same time, temporary transfer pages must remain excluded from search results to protect user-provided content.

## What Changes

- Add descriptive homepage metadata, a canonical URL, and Open Graph sharing metadata.
- Publish a sitemap that lists only the public homepage and a robots policy that points crawlers to it.
- Return `X-Robots-Tag: noindex, nofollow, nosnippet` for transfer, creation-result, expiry, and API responses.

## Capabilities

### New Capabilities

- `search-discoverability`: Defines public homepage discovery metadata and prevents temporary content from being indexed.

### Modified Capabilities

- None.

## Impact

- Affects the frontend HTML entry point and adds public static crawler files.
- Affects Spring MVC response headers for non-homepage routes.
- Does not change transfer APIs, page layout, or user-visible transfer behavior.
