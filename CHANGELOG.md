# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.0.1] - 2025-07-21

### Added

- **Resilience:**
  - Implemented a circuit breaker pattern using `opossum` for external API calls in `api/src/services/timezone-fetcher.service.ts` to prevent cascading failures.
  - Added a retry mechanism with exponential backoff and jitter for failed operations in `api/src/utils/retry.ts`.
- **Observability:**
  - Exposed a `/metrics` endpoint for Prometheus using `prom-client` in `api/src/services/metrics.service.ts`.
  - Added metrics for session starts, attestation failures, and grid mode downgrades.
- **Attestation Queue:**
  - Implemented a queue for attestations using `bullmq` and `ioredis` in `api/src/services/queue.service.ts`.
  - Added a worker to process attestations and a producer to add jobs to the queue.
- **Testing:**
  - Set up Jest and `ts-jest` for unit testing.
  - Added tests for the `RetryManager` in `api/src/utils/retry.test.ts`.

### Changed

- Updated `api/src/steel-browser-plugin.ts` to integrate the new `QueueService` and `MetricsService`.
- Modified `api/src/index.ts` to support running the server in a test environment.
- Updated `api/tsconfig.json` to support ES modules and `import.meta`.
- Updated `api/package.json` with new dependencies and a `test` script.

### New Files

- `api/jest.config.cjs`
- `api/src/utils/retry.test.ts`
- `api/src/services/queue.service.ts`
- `api/src/services/metrics.service.ts`
- `CHANGELOG.md`
