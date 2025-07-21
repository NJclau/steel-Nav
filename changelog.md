# Changelog

## [1.0.1] - 2025-07-21

### Added

-   **Session Encryption:** Implemented session encryption using AES-256-GCM to enhance security.
-   **WCAG Validation:** Added WCAG validation to ensure accessibility compliance.
-   **GridMonitor Stability Logic:** Implemented GridMonitor stability logic to improve the reliability of the grid.
-   **Prometheus Metrics:** Added Prometheus metrics to monitor the health of the application.
-   **Circuit Breaker:** Added a circuit breaker to prevent cascading failures.
-   **Retry Logic:** Added retry logic to make the system more resilient to transient failures.

### Changed

-   **`api/src/modules/sessions/sessions.controller.ts`:** Modified to include session encryption logic.
-   **`api/src/services/cdp/cdp.service.ts`:** Modified to include WCAG validation logic.
-   **`api/src/modules/selenium/selenium.routes.ts`:** Modified to include GridMonitor stability logic.
-   **`api/src/index.ts`:** Modified to include a `/metrics` endpoint to expose Prometheus metrics.
-   **`api/src/types/fastify.d.ts`:** Modified to include the `redis` and `cdpService` properties on the `FastifyInstance` type.
-   **`api/package.json`:** Modified to include the `prebuild` script.

### Fixed

-   **TypeScript Errors:** Fixed various TypeScript errors that were preventing the code from compiling.
-   **Server Start Issue:** Fixed an issue that was preventing the server from starting.
