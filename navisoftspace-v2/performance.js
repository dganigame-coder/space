export const QUALITY_PRESETS = Object.freeze({
  performance: { maxPixelRatio: 1, minPixelRatio: 0.6, targetFps: 30, starCount: 3500 },
  balanced: { maxPixelRatio: 1.25, minPixelRatio: 0.7, targetFps: 45, starCount: 7000 },
  high: { maxPixelRatio: 1.5, minPixelRatio: 0.85, targetFps: 60, starCount: 11000 },
  ultra: { maxPixelRatio: 2, minPixelRatio: 1, targetFps: 60, starCount: 16000 },
});

export function detectQuality() {
  const mobile = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent);
  const cores = navigator.hardwareConcurrency || 4;
  const memory = navigator.deviceMemory || 4;
  if (mobile || cores <= 4 || memory <= 4) return 'balanced';
  if (cores >= 8 && memory >= 8) return 'ultra';
  return 'high';
}

export class PerformanceManager {
  constructor(renderer, quality = 'auto') {
    this.renderer = renderer;
    this.elapsedSinceAdjustment = 0;
    this.frameTimeTotal = 0;
    this.frameCount = 0;
    this.fps = 0;
    this.setQuality(quality);
  }

  setQuality(quality) {
    this.quality = quality === 'auto' || !QUALITY_PRESETS[quality] ? detectQuality() : quality;
    this.preset = QUALITY_PRESETS[this.quality];
    this.pixelRatio = Math.min(window.devicePixelRatio || 1, this.preset.maxPixelRatio);
    this.applyPixelRatio();
    return this.quality;
  }

  applyPixelRatio() {
    this.renderer.setPixelRatio(this.pixelRatio);
  }

  update(deltaSeconds) {
    if (!Number.isFinite(deltaSeconds) || deltaSeconds <= 0) return false;
    this.frameTimeTotal += deltaSeconds;
    this.frameCount += 1;
    this.elapsedSinceAdjustment += deltaSeconds;

    if (this.elapsedSinceAdjustment < 1.5) return false;

    this.fps = this.frameCount / this.frameTimeTotal;
    const previous = this.pixelRatio;
    if (this.fps < this.preset.targetFps * 0.82) {
      this.pixelRatio = Math.max(this.preset.minPixelRatio, this.pixelRatio - 0.1);
    } else if (this.fps > this.preset.targetFps * 0.97) {
      this.pixelRatio = Math.min(
        window.devicePixelRatio || 1,
        this.preset.maxPixelRatio,
        this.pixelRatio + 0.05,
      );
    }

    this.frameTimeTotal = 0;
    this.frameCount = 0;
    this.elapsedSinceAdjustment = 0;

    if (Math.abs(previous - this.pixelRatio) < 0.001) return false;
    this.applyPixelRatio();
    return true;
  }
}
