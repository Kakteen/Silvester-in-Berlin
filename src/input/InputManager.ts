import type { Direction } from '../types/game';

export interface InputCallbacks {
  onHop: (dir: Direction) => void;
  onTogglePause: () => void;
  onQuickRestart: () => void;
  onUserGesture?: () => void;
}

const SWIPE_THRESHOLD_PX = 24;

export class InputManager {
  private surface: HTMLElement;
  private callbacks: InputCallbacks;
  private activePointerId: number | null = null;
  private startX = 0;
  private startY = 0;

  constructor(surface: HTMLElement, callbacks: InputCallbacks) {
    this.surface = surface;
    this.callbacks = callbacks;

    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('blur', this.handleResetPointer);
    window.addEventListener('pointerup', this.handleWindowPointerUp);
    window.addEventListener('pointercancel', this.handlePointerCancel);
    this.surface.addEventListener('pointerdown', this.handlePointerDown);
    this.surface.addEventListener('pointerup', this.handlePointerUp);
    this.surface.addEventListener('pointercancel', this.handlePointerCancel);
    this.surface.addEventListener('lostpointercapture', this.handleResetPointer);
  }

  private handleKeyDown = (e: KeyboardEvent): void => {
    this.callbacks.onUserGesture?.();

    const target = e.target as HTMLElement | null;
    if (
      target &&
      (target.tagName === 'INPUT' ||
        target.tagName === 'TEXTAREA' ||
        target.isContentEditable)
    ) {
      return;
    }

    switch (e.code) {
      case 'ArrowUp':
      case 'KeyW':
        e.preventDefault();
        this.callbacks.onHop('up');
        break;
      case 'ArrowDown':
      case 'KeyS':
        e.preventDefault();
        this.callbacks.onHop('down');
        break;
      case 'ArrowLeft':
      case 'KeyA':
        e.preventDefault();
        this.callbacks.onHop('left');
        break;
      case 'ArrowRight':
      case 'KeyD':
        e.preventDefault();
        this.callbacks.onHop('right');
        break;
      case 'Escape':
      case 'KeyP':
        e.preventDefault();
        this.callbacks.onTogglePause();
        break;
      case 'Space':
        e.preventDefault();
        this.callbacks.onTogglePause();
        break;
      case 'KeyR':
        this.callbacks.onQuickRestart();
        break;
    }
  };

  private handlePointerDown = (e: PointerEvent): void => {
    this.callbacks.onUserGesture?.();
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    if (this.activePointerId !== null && !e.isPrimary) return;

    this.activePointerId = e.pointerId;
    this.startX = e.clientX;
    this.startY = e.clientY;
    try {
      this.surface.setPointerCapture(e.pointerId);
    } catch {
      // Ignore if pointer capture is unavailable
    }
  };

  private handlePointerUp = (e: PointerEvent): void => {
    if (this.activePointerId !== e.pointerId) return;
    this.activePointerId = null;

    const dx = e.clientX - this.startX;
    const dy = e.clientY - this.startY;
    const dist = Math.hypot(dx, dy);

    if (dist < SWIPE_THRESHOLD_PX) {
      // Tap = hop forward
      this.callbacks.onHop('up');
      return;
    }

    if (Math.abs(dx) > Math.abs(dy)) {
      this.callbacks.onHop(dx > 0 ? 'right' : 'left');
    } else {
      this.callbacks.onHop(dy < 0 ? 'up' : 'down');
    }
  };

  private handleWindowPointerUp = (e: PointerEvent): void => {
    if (this.activePointerId === e.pointerId) {
      this.activePointerId = null;
    }
  };

  private handlePointerCancel = (e: PointerEvent): void => {
    if (this.activePointerId === e.pointerId) {
      this.activePointerId = null;
    }
  };

  private handleResetPointer = (): void => {
    this.activePointerId = null;
  };

  public dispose(): void {
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('blur', this.handleResetPointer);
    window.removeEventListener('pointerup', this.handleWindowPointerUp);
    window.removeEventListener('pointercancel', this.handlePointerCancel);
    this.surface.removeEventListener('pointerdown', this.handlePointerDown);
    this.surface.removeEventListener('pointerup', this.handlePointerUp);
    this.surface.removeEventListener('pointercancel', this.handlePointerCancel);
    this.surface.removeEventListener('lostpointercapture', this.handleResetPointer);
  }
}
