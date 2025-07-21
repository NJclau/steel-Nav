import { collectDefaultMetrics, Registry } from 'prom-client';

export class MetricsService {
  private registry: Registry;

  constructor() {
    this.registry = new Registry();
    collectDefaultMetrics({ register: this.registry });
  }

  getMetrics() {
    return this.registry.metrics();
  }

  get aom_sessions_started_total() {
    return this.registry.getSingleMetric('aom_sessions_started_total');
  }

  get attestations_failed_total() {
    return this.registry.getSingleMetric('attestations_failed_total');
  }

  get gridmode_downgrades_total() {
    return this.registry.getSingleMetric('gridmode_downgrades_total');
  }
}
