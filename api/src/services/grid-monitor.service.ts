export class GridMonitor {
  private instabilityTimestamps: number[] = [];
  private readonly windowMs = 180000; // 3 minutes
  private readonly maxInstabilityEvents = 3;

  /**
   * Checks if the grid is currently considered stable.
   * Stability is defined as having fewer than `maxInstabilityEvents` in the last `windowMs`.
   * This method also purges old instability events from the record.
   * @returns {boolean} `true` if the grid is stable, `false` otherwise.
   */
  public isStable(): boolean {
    const now = Date.now();
    // Filter out timestamps that are older than the time window
    this.instabilityTimestamps = this.instabilityTimestamps.filter(
      (timestamp) => now - timestamp < this.windowMs
    );
    return this.instabilityTimestamps.length < this.maxInstabilityEvents;
  }

  /**
   * Records an instability event.
   * This should be called when an event that indicates grid instability occurs.
   */
  public recordInstability(): void {
    this.instabilityTimestamps.push(Date.now());
  }
}
