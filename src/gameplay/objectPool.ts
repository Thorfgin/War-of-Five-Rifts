import { Poolable } from '../types/core.js';

export class ObjectPool<T extends Poolable> {
  private readonly items: T[];

  constructor(capacity: number, factory: () => T) {
    const safeCapacity = Math.max(1, Math.floor(capacity));
    this.items = [];
    for (let i = 0; i < safeCapacity; i++) {
      const item = factory();
      item.active = false;
      this.items.push(item);
    }
  }

  public getCapacity(): number {
    return this.items.length;
  }

  public getActiveCount(): number {
    let count = 0;
    for (let i = 0; i < this.items.length; i++) {
      if (this.items[i].active) {
        count += 1;
      }
    }
    return count;
  }

  public getAllItems(): readonly T[] {
    return this.items;
  }

  public acquire(): T | null {
    for (let i = 0; i < this.items.length; i++) {
      const item = this.items[i];
      if (!item.active) {
        item.reset();
        item.active = true;
        return item;
      }
    }
    return null;
  }

  public release(item: T): void {
    item.reset();
    item.active = false;
  }

  public releaseAll(): void {
    for (let i = 0; i < this.items.length; i++) {
      this.items[i].reset();
      this.items[i].active = false;
    }
  }
}
