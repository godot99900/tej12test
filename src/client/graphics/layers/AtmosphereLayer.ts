import { GameView } from "../../../core/game/GameView";
import { TransformHandler } from "../TransformHandler";
import { Layer } from "./Layer";

export class AtmosphereLayer implements Layer {
  priority = 6; // Low priority - can be skipped when frame budget is exceeded
  
  private vignetteCanvas: HTMLCanvasElement;
  private vignetteContext: CanvasRenderingContext2D;
  private lastWidth = 0;
  private lastHeight = 0;
  private animationTime = 0;
  private oceanPulseCanvas: HTMLCanvasElement;
  private oceanPulseContext: CanvasRenderingContext2D;
  private lastOceanRender = 0;
  private oceanRenderInterval = 100;

  constructor(
    private game: GameView,
    private transformHandler: TransformHandler,
  ) {}

  shouldTransform(): boolean {
    return false;
  }

  init() {
    this.vignetteCanvas = document.createElement("canvas");
    const ctx = this.vignetteCanvas.getContext("2d", { alpha: true });
    if (!ctx) throw new Error("2d context not supported");
    this.vignetteContext = ctx;
    
    this.oceanPulseCanvas = document.createElement("canvas");
    const oceanCtx = this.oceanPulseCanvas.getContext("2d", { alpha: true });
    if (!oceanCtx) throw new Error("2d context not supported");
    this.oceanPulseContext = oceanCtx;
    
    this.updateVignette();
  }

  redraw() {
    this.updateVignette();
  }

  tick() {
    this.animationTime += 0.02;
  }

  private updateVignette() {
    const width = window.innerWidth;
    const height = window.innerHeight;

    if (width === this.lastWidth && height === this.lastHeight) {
      return;
    }

    this.lastWidth = width;
    this.lastHeight = height;
    this.vignetteCanvas.width = width;
    this.vignetteCanvas.height = height;
    this.oceanPulseCanvas.width = this.game.width();
    this.oceanPulseCanvas.height = this.game.height();

    this.renderVignette();
  }

  private renderVignette() {
    const ctx = this.vignetteContext;
    const width = this.vignetteCanvas.width;
    const height = this.vignetteCanvas.height;

    ctx.clearRect(0, 0, width, height);

    const centerX = width / 2;
    const centerY = height / 2;
    const maxRadius = Math.sqrt(centerX * centerX + centerY * centerY);

    const gradient = ctx.createRadialGradient(
      centerX, centerY, 0,
      centerX, centerY, maxRadius
    );

    gradient.addColorStop(0, "rgba(255, 255, 255, 0.03)");
    gradient.addColorStop(0.2, "rgba(0, 0, 0, 0)");
    gradient.addColorStop(0.5, "rgba(0, 5, 15, 0.05)");
    gradient.addColorStop(0.7, "rgba(0, 8, 20, 0.12)");
    gradient.addColorStop(0.85, "rgba(0, 10, 25, 0.22)");
    gradient.addColorStop(1.0, "rgba(0, 12, 30, 0.35)");

    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, height);
  }

  private renderOceanPulse() {
    const now = Date.now();
    if (now - this.lastOceanRender < this.oceanRenderInterval) {
      return;
    }
    this.lastOceanRender = now;

    const ctx = this.oceanPulseContext;
    const width = this.oceanPulseCanvas.width;
    const height = this.oceanPulseCanvas.height;

    ctx.clearRect(0, 0, width, height);

    const time = this.animationTime;
    
    for (let i = 0; i < 12; i++) {
      const wavePhase = (time * 0.3 + i * 0.52) % 6.28;
      const waveAlpha = Math.sin(wavePhase) * 0.04 + 0.035;
      
      if (waveAlpha > 0.015) {
        const waveY = (i / 12) * height + Math.sin(time * 0.4 + i * 0.8) * 30;
        const waveAmplitude = 15 + Math.sin(time * 0.2 + i) * 8;
        
        ctx.beginPath();
        ctx.moveTo(0, waveY);
        
        for (let x = 0; x <= width; x += 20) {
          const y = waveY + Math.sin((x / 100) + time * 0.5 + i * 0.3) * waveAmplitude;
          ctx.lineTo(x, y);
        }
        
        ctx.strokeStyle = `rgba(0, 180, 220, ${waveAlpha})`;
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
    }
    
    const numPulses = 8;
    for (let i = 0; i < numPulses; i++) {
      const phase = (time + i * 1.2) % 6.28;
      const alpha = Math.sin(phase) * 0.06 + 0.05;
      
      if (alpha > 0.02) {
        const pulseX = (Math.sin(time * 0.2 + i * 1.1) * 0.42 + 0.5) * width;
        const pulseY = (Math.cos(time * 0.18 + i * 1.3) * 0.42 + 0.5) * height;
        const pulseRadius = 60 + Math.sin(time * 0.35 + i) * 25;

        const gradient = ctx.createRadialGradient(
          pulseX, pulseY, 0,
          pulseX, pulseY, pulseRadius
        );

        gradient.addColorStop(0, `rgba(0, 200, 240, ${alpha})`);
        gradient.addColorStop(0.5, `rgba(0, 160, 210, ${alpha * 0.5})`);
        gradient.addColorStop(1, "rgba(0, 120, 180, 0)");

        ctx.fillStyle = gradient;
        ctx.fillRect(
          pulseX - pulseRadius,
          pulseY - pulseRadius,
          pulseRadius * 2,
          pulseRadius * 2
        );
      }
    }

    for (let i = 0; i < 6; i++) {
      const ripplePhase = (time * 0.8 + i * 1.05) % 6.28;
      const rippleAlpha = Math.sin(ripplePhase) * 0.035 + 0.03;
      
      if (rippleAlpha > 0.015) {
        const rippleX = (Math.sin(time * 0.12 + i * 2.1) * 0.4 + 0.5) * width;
        const rippleY = (Math.cos(time * 0.1 + i * 1.8) * 0.4 + 0.5) * height;
        const rippleRadius = 30 + (ripplePhase / 6.28) * 50;
        
        ctx.beginPath();
        ctx.arc(rippleX, rippleY, rippleRadius, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(80, 200, 255, ${rippleAlpha * (1 - ripplePhase / 6.28)})`;
        ctx.lineWidth = 1;
        ctx.stroke();
        
        ctx.beginPath();
        ctx.arc(rippleX, rippleY, rippleRadius * 0.6, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(100, 220, 255, ${rippleAlpha * 0.7 * (1 - ripplePhase / 6.28)})`;
        ctx.stroke();
      }
    }

    for (let i = 0; i < 5; i++) {
      const linePhase = (time * 0.5 + i * 1.25) % 6.28;
      const lineAlpha = Math.sin(linePhase) * 0.04 + 0.03;
      
      if (lineAlpha > 0.015) {
        const startX = Math.sin(time * 0.12 + i * 1.7) * width * 0.38 + width * 0.5;
        const startY = Math.cos(time * 0.1 + i * 2.0) * height * 0.38 + height * 0.5;
        const endX = startX + Math.cos(time * 0.2 + i) * 120;
        const endY = startY + Math.sin(time * 0.15 + i) * 100;

        ctx.beginPath();
        ctx.moveTo(startX, startY);
        
        const ctrlX1 = startX + (endX - startX) * 0.3 + Math.sin(time * 0.35 + i) * 35;
        const ctrlY1 = startY + (endY - startY) * 0.3 + Math.cos(time * 0.3 + i) * 25;
        const ctrlX2 = startX + (endX - startX) * 0.7 + Math.cos(time * 0.4 + i) * 30;
        const ctrlY2 = startY + (endY - startY) * 0.7 + Math.sin(time * 0.38 + i) * 20;
        
        ctx.bezierCurveTo(ctrlX1, ctrlY1, ctrlX2, ctrlY2, endX, endY);
        
        ctx.strokeStyle = `rgba(0, 200, 240, ${lineAlpha})`;
        ctx.lineWidth = 2;
        ctx.stroke();
        
        ctx.strokeStyle = `rgba(120, 230, 255, ${lineAlpha * 0.5})`;
        ctx.lineWidth = 1;
        ctx.stroke();
      }
    }
    
    for (let i = 0; i < 10; i++) {
      const sparkPhase = (time * 1.0 + i * 0.63) % 6.28;
      const sparkAlpha = Math.sin(sparkPhase) * 0.1 + 0.06;
      
      if (sparkAlpha > 0.03) {
        const sparkX = (Math.sin(time * 0.25 + i * 2.1) * 0.45 + 0.5) * width;
        const sparkY = (Math.cos(time * 0.22 + i * 1.7) * 0.45 + 0.5) * height;
        
        ctx.beginPath();
        ctx.arc(sparkX, sparkY, 2, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(180, 255, 255, ${sparkAlpha})`;
        ctx.fill();
        
        const gradient = ctx.createRadialGradient(sparkX, sparkY, 0, sparkX, sparkY, 10);
        gradient.addColorStop(0, `rgba(0, 210, 250, ${sparkAlpha * 0.4})`);
        gradient.addColorStop(1, "rgba(0, 170, 210, 0)");
        ctx.fillStyle = gradient;
        ctx.fillRect(sparkX - 10, sparkY - 10, 20, 20);
      }
    }
  }

  renderLayer(context: CanvasRenderingContext2D) {
    if (this.lastWidth !== window.innerWidth || this.lastHeight !== window.innerHeight) {
      this.updateVignette();
    }

    this.renderOceanPulse();

    const scale = this.transformHandler.scale;
    if (scale < 0.8) {
      context.save();
      context.globalAlpha = Math.max(0.2, 0.6 - scale * 0.5);
      context.globalCompositeOperation = "lighter";
      this.transformHandler.handleTransform(context);
      context.drawImage(
        this.oceanPulseCanvas,
        -this.game.width() / 2,
        -this.game.height() / 2,
        this.game.width(),
        this.game.height(),
      );
      context.restore();
    }

    context.globalAlpha = 1;
    context.globalCompositeOperation = "multiply";
    context.drawImage(this.vignetteCanvas, 0, 0);
    context.globalCompositeOperation = "source-over";
  }
}
