import type { SimEvent } from './types.ts';

export type SimEventListener = (event: SimEvent) => void;

export class SimEventBus {
  private listeners: Set<SimEventListener> = new Set();

  on(listener: SimEventListener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  off(listener: SimEventListener): void {
    this.listeners.delete(listener);
  }

  emit(event: SimEvent): void {
    for (const listener of this.listeners) {
      listener(event);
    }
  }

  clear(): void {
    this.listeners.clear();
  }
}
