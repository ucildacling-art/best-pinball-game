// Keyboard and mouse/pointer input controller for LUMEN REEF.

import { CANVAS_HEIGHT, CANVAS_WIDTH } from './config.js';

export function createInputController(canvas, handlers) {
  const input = {
    leftFlipper: false,
    rightFlipper: false,
    plungerHeld: false,
    mouseLeft: false,
    mouseRight: false,
    keyLeft: false,
    keyRight: false,
    keyPlunger: false,
  };

  function syncFlippers() {
    const nextLeft = input.keyLeft || input.mouseLeft;
    const nextRight = input.keyRight || input.mouseRight;
    if (nextLeft && !input.leftFlipper) handlers.onLeftFlip?.();
    if (nextRight && !input.rightFlipper) handlers.onRightFlip?.();
    input.leftFlipper = nextLeft;
    input.rightFlipper = nextRight;
  }

  function syncPlunger() {
    const nextPlunger = input.keyPlunger;
    if (input.plungerHeld && !nextPlunger) {
      handlers.onPlungerRelease?.();
    }
    input.plungerHeld = nextPlunger;
  }

  function toCanvasCoords(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return { x: CANVAS_WIDTH / 2, y: CANVAS_HEIGHT / 2 };
    return {
      x: ((clientX - rect.left) / rect.width) * CANVAS_WIDTH,
      y: ((clientY - rect.top) / rect.height) * CANVAS_HEIGHT,
    };
  }

  function onKeyDown(ev) {
    if (ev.repeat) return;
    const code = ev.code;
    if (code === 'KeyZ' || code === 'ShiftLeft' || code === 'ArrowLeft') {
      ev.preventDefault();
      input.keyLeft = true;
      syncFlippers();
    } else if (code === 'Slash' || code === 'ShiftRight' || code === 'ArrowRight') {
      ev.preventDefault();
      input.keyRight = true;
      syncFlippers();
    } else if (code === 'Space' || code === 'ArrowDown') {
      ev.preventDefault();
      if (handlers.onPrimaryAction?.()) return;
      input.keyPlunger = true;
      syncPlunger();
    } else if (code === 'Enter') {
      ev.preventDefault();
      handlers.onPrimaryAction?.();
    } else if (code === 'KeyP' || code === 'Escape') {
      ev.preventDefault();
      handlers.onTogglePause?.();
    } else if (code === 'KeyR') {
      ev.preventDefault();
      handlers.onRestart?.();
    } else if (code === 'KeyM') {
      ev.preventDefault();
      handlers.onToggleMute?.();
    } else if (code === 'ArrowUp' || code === 'KeyX') {
      ev.preventDefault();
      handlers.onNudge?.();
    }
  }

  function onKeyUp(ev) {
    const code = ev.code;
    if (code === 'KeyZ' || code === 'ShiftLeft' || code === 'ArrowLeft') {
      input.keyLeft = false;
      syncFlippers();
    } else if (code === 'Slash' || code === 'ShiftRight' || code === 'ArrowRight') {
      input.keyRight = false;
      syncFlippers();
    } else if (code === 'Space' || code === 'ArrowDown') {
      input.keyPlunger = false;
      syncPlunger();
    }
  }

  function onPointerDown(ev) {
    canvas.focus();
    const pos = toCanvasCoords(ev.clientX, ev.clientY);
    if (handlers.onCanvasClick?.(pos.x, pos.y)) return;

    if (pos.x < CANVAS_WIDTH / 2) {
      input.mouseLeft = true;
    } else {
      input.mouseRight = true;
    }
    syncFlippers();
  }

  function onPointerUp() {
    if (input.mouseLeft || input.mouseRight) {
      input.mouseLeft = false;
      input.mouseRight = false;
      syncFlippers();
    }
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointerup', onPointerUp);
  window.addEventListener('blur', () => {
    input.keyLeft = false;
    input.keyRight = false;
    input.mouseLeft = false;
    input.mouseRight = false;
    input.keyPlunger = false;
    syncFlippers();
    syncPlunger();
  });

  return input;
}
