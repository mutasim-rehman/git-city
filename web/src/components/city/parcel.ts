import * as T from "three";

/**
 * Numbers that change every frame, for many drawings at once, in one buffer.
 * With a buffer for each drawing, the processor and the graphics chip wait for each other
 * once per buffer. On a full street that took longer than drawing it.
 */
export class Parcel {
  readonly rows: Float32Array;
  private readonly data: T.InstancedInterleavedBuffer;
  /** Room for `most` things that take `words` numbers each. */
  constructor(readonly words: number, readonly most: number) {
    this.rows = new Float32Array(words * most);
    this.data = new T.InstancedInterleavedBuffer(this.rows, words).setUsage(T.DynamicDrawUsage) as T.InstancedInterleavedBuffer;
  }
  /** How a drawing reads its part: `size` numbers from number `from` on, for the things that begin at `first`. */
  read(size: number, first: number, from = 0) {
    return new T.InterleavedBufferAttribute(this.data, size, first * this.words + from);
  }
  /** Where the copies of a mesh stand, when the first 16 numbers of each thing are its place. */
  places(first: number) {
    return this.read(16, first) as unknown as T.InstancedBufferAttribute;
  }
  /** Send the first `n` things. */
  send(n: number) {
    this.data.clearUpdateRanges();
    this.data.addUpdateRange(0, n * this.words);
    this.data.needsUpdate = true;
  }
}
