const TIER_ORDER = ['Low', 'Medium', 'High'];

const TIER_CONFIG = {
  High: {
    tier: 'High',
    maxDpr: 2,
    bloomLevels: 5,
    bloomEnabled: true,
    particleScale: 1.0,
    twoOctaveSea: true
  },
  Medium: {
    tier: 'Medium',
    maxDpr: 1.25,
    bloomLevels: 4,
    bloomEnabled: true,
    particleScale: 0.6,
    twoOctaveSea: true
  },
  Low: {
    tier: 'Low',
    maxDpr: 1.0,
    bloomLevels: 0,
    bloomEnabled: false,
    particleScale: 0.3,
    twoOctaveSea: false
  }
};

export class QualityManager {
  constructor(hasFloatFbo) {
    this.hasFloatFbo = hasFloatFbo;
    const mobile = /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent);
    this.tierIdx = mobile ? 1 : 2;
    this.emaMs = 16.6;
    this.slowAccum = 0;
    this.fastAccum = 0;
    this.upgradedOnce = false;
    this.reducedMotion = Boolean(
      window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches
    );
    if (window.matchMedia) {
      const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
      mq.addEventListener?.('change', e => {
        this.reducedMotion = e.matches;
      });
    }
  }

  get config() {
    const cfg = { ...TIER_CONFIG[TIER_ORDER[this.tierIdx]] };
    if (!this.hasFloatFbo) cfg.bloomEnabled = false;
    if (this.reducedMotion) {
      cfg.particleScale = Math.min(cfg.particleScale, 0.3);
    }
    return cfg;
  }

  getDpr() {
    const raw = window.devicePixelRatio || 1;
    return Math.min(raw, this.config.maxDpr);
  }

  /**
   * Update EMA frame duration; returns true if tier changed.
   * @param {number} dtMs
   */
  sampleFrame(dtMs) {
    if (dtMs > 200) return false; // ignore tab-switch spikes
    this.emaMs = this.emaMs * 0.92 + dtMs * 0.08;

    if (this.emaMs > 20) {
      this.slowAccum += dtMs / 1000;
      this.fastAccum = 0;
      if (this.slowAccum >= 3 && this.tierIdx > 0) {
        this.tierIdx -= 1;
        this.slowAccum = 0;
        return true;
      }
    } else if (this.emaMs < 12 && !this.upgradedOnce) {
      this.fastAccum += dtMs / 1000;
      this.slowAccum = 0;
      if (this.fastAccum >= 10 && this.tierIdx < 2) {
        this.tierIdx += 1;
        this.fastAccum = 0;
        this.upgradedOnce = true;
        return true;
      }
    } else {
      this.slowAccum = Math.max(0, this.slowAccum - dtMs / 2000);
      this.fastAccum = 0;
    }

    return false;
  }
}
