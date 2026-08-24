## Why

PasteHub can be run locally, but it has no production-ready deployment package for a private host connected through Cloudflare Tunnel. Maintainers need a repeatable way to deploy the complete service without exposing internal data services to the host network.

## What Changes

- Add a Compose deployment containing one application image, MySQL, Redis, SeaweedFS, and cloudflared.
- Build the Vue application into the Spring Boot application's static resources so one `app` container serves both the website and API.
- Provide durable, internal-only data services and configurable runtime secrets.
- Document Cloudflare Tunnel routing for the main application domain and the public S3 endpoint required by browser image transfers.

## Capabilities

### New Capabilities

- `containerized-production-deployment`: Deploy PasteHub as a self-contained Docker Compose stack through Cloudflare Tunnel while keeping data services private.

### Modified Capabilities

- `image-transfer`: Public object-storage routing and CORS support enable browser upload and retrieval in the Compose deployment.
- `runtime-data-services`: Production data services are supplied by the deployment stack with durable storage and no host-published database or cache ports.

## Impact

- Adds Docker build files, deployment Compose/configuration assets, environment-variable examples, and deployment documentation.
- Updates the Spring Boot build to package the frontend assets.
- Adds SeaweedFS S3 CORS configuration and operational dependencies on Docker Compose, Cloudflare Tunnel, and a configured Cloudflare domain.
