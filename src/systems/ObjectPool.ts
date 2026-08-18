export class ObjectPool<T> {
  private available: T[] = [];
  private created = 0;

  constructor(
    private readonly factory: () => T,
    private readonly reset: (item: T) => void,
    private readonly max: number,
  ) {}

  acquire(): T | null {
    const item = this.available.pop();
    if (item) return item;
    if (this.created >= this.max) return null;
    this.created += 1;
    return this.factory();
  }

  release(item: T): void {
    this.reset(item);
    if (this.available.length < this.max) this.available.push(item);
  }

  get size(): number {
    return this.created - this.available.length;
  }

  get capacity(): number {
    return this.max;
  }

  get availableCount(): number {
    return this.available.length;
  }

  clear(): void {
    this.available = [];
    this.created = 0;
  }
}
