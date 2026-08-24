## 1. Unified application image

- [x] 1.1 Add a multi-stage Dockerfile that builds the Vue frontend, packages it into Spring Boot static resources, and runs the application on Java 17.
- [x] 1.2 Configure SPA fallback so direct browser visits to existing frontend routes are served by the unified application.
- [ ] 1.3 Add Docker build exclusions and verify the application image builds successfully.

## 2. Production service stack

- [x] 2.1 Add a production Compose file for `app`, MySQL, Redis, one persistent SeaweedFS S3 service, and `cloudflared`, with restart policies and dependency health checks.
- [x] 2.2 Configure production environment variables for database, Redis, public S3 endpoint, rate limiting, and object-storage credentials without publishing MySQL, Redis, or SeaweedFS management ports.
- [x] 2.3 Add SeaweedFS S3 authentication and CORS configuration that allows browser image transfers from the configured application origin.

## 3. Cloudflare and operator configuration

- [x] 3.1 Add a non-secret environment example covering domains, passwords, S3 credentials, and the Cloudflare Tunnel token; ensure real local environment files are ignored.
- [x] 3.2 Document Cloudflare Tunnel public-hostname setup for the app and S3 services, initial deployment, validation, backup, upgrade, and rollback.

## 4. Verification

- [x] 4.1 Validate Compose interpolation and service configuration using the example environment values.
- [ ] 4.2 Build the unified application image and run the frontend/backend automated checks.
