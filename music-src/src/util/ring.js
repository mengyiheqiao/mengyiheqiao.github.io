/**
 * Fixed-capacity Float32Array ring buffer for WebGL2 instanced rendering.
 */
export class InstanceRing {
  /**
   * @param {number} capacity
   * @param {number} floatsPerInstance
   */
  constructor(capacity, floatsPerInstance) {
    this.capacity = capacity;
    this.stride = floatsPerInstance;
    this.data = new Float32Array(capacity * floatsPerInstance);
    this.head = 0;
    this.count = 0;
  }

  /**
   * @param {...number} values
   * @returns {number} slot index
   */
  push(...values) {
    const slot = this.head;
    const base = slot * this.stride;
    for (let i = 0; i < this.stride; i += 1) {
      this.data[base + i] = values[i] ?? 0;
    }
    this.head = (this.head + 1) % this.capacity;
    if (this.count < this.capacity) {
      this.count += 1;
    }
    return slot;
  }

  clear() {
    this.head = 0;
    this.count = 0;
  }
}
