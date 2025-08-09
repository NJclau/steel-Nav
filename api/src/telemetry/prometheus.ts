import { Counter, register, Gauge } from 'prom-client';

export const steel_sessions_started_total = new Counter({
  name: 'steel_sessions_started_total',
  help: 'Total number of Steel Browser sessions started.',
});

export const steel_navigation_failures_total = new Counter({
  name: 'steel_navigation_failures_total',
  help: 'Total number of navigation failures.',
});

export const steel_wcag_fallback_total = new Counter({
  name: 'steel_wcag_fallback_total',
  help: 'Total number of times WCAG validation fell back to a default.',
});

export const steel_attestation_pending_total = new Gauge({
    name: 'steel_attestation_pending_total',
    help: 'The number of attestations currently pending in the queue.',
});

export const prometheusRegistry = register;
