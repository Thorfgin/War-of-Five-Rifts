export interface PoolableItem {
  active: boolean;
  reset?: () => void;
}

export interface PoolTelemetry {
  capacity: number;
  activeCount: number;
  peakActiveCount: number;
  totalAcquires: number;
  totalReleases: number;
  exhaustionCount: number;
  utilizationRatio: number;
}

export class ObjectPool<T extends PoolableItem> {
  private readonly items: T[];
  private readonly resetFn: (item: T) => void;
  private activeCount = 0;
  private peakActiveCount = 0;
  private totalAcquires = 0;
  private totalReleases = 0;
  private exhaustionCount = 0;
  private cursor = 0;

  constructor(
    capacity: number,
    factory: () => T,
    resetFn: (item: T) => void = (item) => {
      item.reset?.();
    }
  ) {
    const safeCapacity = Math.max(1, Math.floor(capacity));
    this.resetFn = resetFn;
    this.items = new Array<T>(safeCapacity);
    for (let i = 0; i < safeCapacity; i++) {
      const item = factory();
      item.active = false;
      this.items[i] = item;
    }
  }

  public getCapacity(): number {
    return this.items.length;
  }

  public getActiveCount(): number {
    return this.activeCount;
  }

  public getAllItems(): ReadonlyArray<T> {
    return this.items;
  }

  public acquire(): T | null {
    const len = this.items.length;
    for (let offset = 0; offset < len; offset++) {
      const idx = (this.cursor + offset) % len;
      const item = this.items[idx];
      if (!item.active) {
        this.resetFn(item);
        item.active = true;
        this.activeCount += 1;
        this.totalAcquires += 1;
        if (this.activeCount > this.peakActiveCount) {
          this.peakActiveCount = this.activeCount;
        }
        this.cursor = (idx + 1) % len;
        return item;
      }
    }
    this.exhaustionCount += 1;
    return null;
  }

  public release(item: T): boolean {
    if (!item.active) {
      return false;
    }
    item.active = false;
    this.resetFn(item);
    this.activeCount = Math.max(0, this.activeCount - 1);
    this.totalReleases += 1;
    return true;
  }

  public releaseAll(): void {
    for (let i = 0; i < this.items.length; i++) {
      const item = this.items[i];
      if (item.active) {
        item.active = false;
        this.resetFn(item);
      }
    }
    this.activeCount = 0;
    this.cursor = 0;
  }

  public recountActive(): number {
    let count = 0;
    for (let i = 0; i < this.items.length; i++) {
      if (this.items[i].active) {
        count += 1;
      }
    }
    this.activeCount = count;
    if (this.activeCount > this.peakActiveCount) {
      this.peakActiveCount = this.activeCount;
    }
    return count;
  }

  public getTelemetry(): PoolTelemetry {
    const capacity = this.items.length;
    return {
      capacity,
      activeCount: this.activeCount,
      peakActiveCount: this.peakActiveCount,
      totalAcquires: this.totalAcquires,
      totalReleases: this.totalReleases,
      exhaustionCount: this.exhaustionCount,
      utilizationRatio: capacity > 0 ? this.activeCount / capacity : 0
    };
  }
}
