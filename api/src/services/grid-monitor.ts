import { register, Counter } from "prom-client";

const gridInstabilityTotal = new Counter({
  name: "grid_instability_total",
  help: "Total number of grid instability events",
});

class GridMonitor {
  private instabilityTimestamps: number[] = [];
  isStable(): boolean {
    const now = Date.now();
    this.instabilityTimestamps = this.instabilityTimestamps.filter(ts => now - ts < 180000);
    return this.instabilityTimestamps.length < 3;
  }
  recordInstability() {
    this.instabilityTimestamps.push(Date.now());
    gridInstabilityTotal.inc();
  }
}

export default new GridMonitor();
