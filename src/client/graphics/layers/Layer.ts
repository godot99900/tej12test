export interface Layer {
  init?: () => void;
  tick?: () => void;
  renderLayer?: (context: CanvasRenderingContext2D) => void;
  shouldTransform?: () => boolean;
  redraw?: () => void;
  priority?: number; // Lower number = higher priority (always rendered). Default is 0 (essential).
}
