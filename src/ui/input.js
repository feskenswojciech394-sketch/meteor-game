// Movement input: arrow keys or WASD, and a floating stick for touch.
const MOVE_KEYS = {
  ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0],
  ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1]
};
const STICK_DEAD_ZONE = 0.12;
const STICK_RESPONSE_MS = 40;
// Share of the stick's width the knob may travel from the centre.
export const STICK_REACH = .33;

export class MovementInput {
  constructor(isBlocked) {
    this.isBlocked = isBlocked;
    this.keys = new Set();
    this.stick = {x: 0, y: 0, analog: true};
    this.stickTarget = {x: 0, y: 0};
    this.activePointer = null;
    this.onStop = null;
    this.zone = document.getElementById('stick-zone');
    this.pad = document.getElementById('joystick');
    this.knob = document.getElementById('stick');
    this.bindKeys();
    this.bindStick();
    window.addEventListener('blur', () => this.reset());
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) this.reset();
    });
  }

  bindKeys() {
    window.addEventListener('keydown', event => {
      if (event.altKey || event.ctrlKey || event.metaKey || !(event.code in MOVE_KEYS)) return;
      if (this.isBlocked()) return;
      event.preventDefault();
      this.keys.add(event.code);
    });
    window.addEventListener('keyup', event => {
      if (this.keys.delete(event.code) && this.activePointer === null && !this.keyboardDirection()) this.onStop?.();
    });
  }

  // The stick's base jumps to wherever the thumb lands inside the zone.
  bindStick() {
    const move = event => {
      if (event.pointerId !== this.activePointer) return;
      const bounds = this.pad.getBoundingClientRect();
      const radius = bounds.width * STICK_REACH;
      const x = (event.clientX - bounds.left - bounds.width / 2) / radius;
      const y = (event.clientY - bounds.top - bounds.height / 2) / radius;
      const distance = Math.hypot(x, y);
      const magnitude = Math.min(distance, 1);
      const strength = Math.max(0, (magnitude - STICK_DEAD_ZONE) / (1 - STICK_DEAD_ZONE));
      const ux = distance ? x / distance : 0;
      const uy = distance ? y / distance : 0;
      this.stickTarget.x = ux * strength;
      this.stickTarget.y = uy * strength;
      // The knob follows the finger directly. Only movement input is filtered.
      this.knob.style.transform = 'translate(' + ux * magnitude * radius + 'px,' + uy * magnitude * radius + 'px)';
    };
    this.zone.addEventListener('pointerdown', event => {
      if (this.isBlocked() || this.activePointer !== null || event.button !== 0) return;
      event.preventDefault();
      this.activePointer = event.pointerId;
      this.zone.setPointerCapture(event.pointerId);
      this.placePad(event);
      this.pad.classList.add('held');
      move(event);
    });
    this.zone.addEventListener('pointermove', move);
    for (const name of ['pointerup', 'pointercancel', 'lostpointercapture']) {
      this.zone.addEventListener(name, event => {
        if (event.pointerId === this.activePointer) this.releaseStick();
      });
    }
  }

  placePad(event) {
    const zone = this.zone.getBoundingClientRect();
    const pad = this.pad.getBoundingClientRect();
    const half = pad.width / 2;
    const x = Math.min(Math.max(event.clientX - zone.left, half), zone.width - half);
    const y = Math.min(Math.max(event.clientY - zone.top, half), zone.height - half);
    Object.assign(this.pad.style, {left: x - half + 'px', top: y - half + 'px', bottom: 'auto'});
  }

  releaseStick() {
    const id = this.activePointer;
    this.activePointer = null;
    if (id !== null && this.zone.hasPointerCapture(id)) this.zone.releasePointerCapture(id);
    this.stick.x = this.stick.y = 0;
    this.stickTarget.x = this.stickTarget.y = 0;
    this.knob.style.transform = '';
    this.pad.classList.remove('held');
    this.pad.removeAttribute('style');
    if (!this.keyboardDirection()) this.onStop?.();
  }

  reset() {
    this.keys.clear();
    this.releaseStick();
  }

  keyboardDirection() {
    let x = 0, y = 0;
    for (const code of this.keys) {
      x += MOVE_KEYS[code][0];
      y += MOVE_KEYS[code][1];
    }
    x = Math.sign(x);
    y = Math.sign(y);
    if (!x && !y) return null;
    const length = Math.hypot(x, y);
    return {x: x / length, y: y / length};
  }

  direction(deltaMs) {
    if (this.isBlocked()) return {x: 0, y: 0};
    if (this.activePointer !== null) {
      const mix = -Math.expm1(-deltaMs / STICK_RESPONSE_MS);
      this.stick.x += (this.stickTarget.x - this.stick.x) * mix;
      this.stick.y += (this.stickTarget.y - this.stick.y) * mix;
      // Filter movements across the centre while held. Release is synchronous.
      if (!this.stickTarget.x && !this.stickTarget.y && Math.hypot(this.stick.x, this.stick.y) < .002) {
        this.stick.x = this.stick.y = 0;
      }
    }
    return this.keyboardDirection() ?? this.stick;
  }
}
