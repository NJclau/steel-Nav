import { promises as fs } from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { steel_wcag_fallback_total } from '../telemetry/prometheus.js';

interface WcagThresholds {
  contrastRatio: number;
  ariaDensity: number;
  focusOrderScore: number;
}

const defaultThresholds: WcagThresholds = {
  contrastRatio: 4.5,
  ariaDensity: 0.005,
  focusOrderScore: 0.95,
};

export class WcagService {
  private thresholds: WcagThresholds = defaultThresholds;
  private logger;

  constructor(logger: { error: (...args: any[]) => void }) {
    this.logger = logger;
    this.loadThresholds();
  }

  private async loadThresholds(): Promise<void> {
    try {
      // Since we are in a module, __dirname is not available.
      // We construct the path from the current file's URL.
      const __filename = fileURLToPath(import.meta.url);
      const __dirname = path.dirname(__filename);
      const filePath = path.resolve(__dirname, '..', 'wcagThresholds.json');
      const data = await fs.readFile(filePath, 'utf-8');
      this.thresholds = JSON.parse(data);
    } catch (error) {
      this.logger.error('Failed to load wcagThresholds.json, using default values.', error);
      steel_wcag_fallback_total.inc();
      this.thresholds = defaultThresholds;
    }
  }

  public getThresholds(): WcagThresholds {
    return this.thresholds;
  }
}
