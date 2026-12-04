import { type Pack } from "@gutentype/content";
import { useEffect, useSyncExternalStore } from "react";
import { IdbReadRows, type LocalReadRows } from "./local.ts";
import { rowKey, toVerseRow, type VerseRow } from "./rows.ts";

export type ReadProgressView = {
  readonly rows: readonly VerseRow[];
  readonly loading: boolean;
};

export type ReadProgressOptions = {
  readonly local?: LocalReadRows;
};

type PackState = {
  readonly rows: Map<string, VerseRow>;
  view: ReadProgressView;
  local: Promise<void> | null;
  loaded: Promise<void> | null;
};

async function quiet<T>(fn: () => Promise<T>): Promise<T | null> {
  try {
    return await fn();
  } catch {
    return null;
  }
}

/**
 * Read progress for every pack: the rows in memory (what the pages render), mirrored to IndexedDB. A finished verse
 * is in memory the moment it is recorded (ISC-15); storage follows without blocking typing and fails quietly.
 */
export class ReadProgressStore {
  readonly #local: LocalReadRows;
  readonly #packs = new Map<string, PackState>();
  readonly #listeners = new Set<() => void>();
  readonly #pending = new Set<Promise<unknown>>();

  constructor({ local = new IdbReadRows() }: ReadProgressOptions = {}) {
    this.#local = local;
  }

  #state(pack: string): PackState {
    let state = this.#packs.get(pack);
    if (state == null) {
      state = {
        rows: new Map(),
        view: { rows: [], loading: true },
        local: null,
        loaded: null,
      };
      this.#packs.set(pack, state);
    }
    return state;
  }

  #track<T>(promise: Promise<T>): Promise<T> {
    this.#pending.add(promise);
    void promise.finally(() => this.#pending.delete(promise));
    return promise;
  }

  #merge(pack: string, rows: readonly VerseRow[]): void {
    const state = this.#state(pack);
    let changed = false;
    for (const row of rows) {
      if (row.pack !== pack) continue;
      const key = rowKey(row);
      const have = state.rows.get(key);
      if (have == null || row.ts > have.ts) {
        state.rows.set(key, row);
        changed = true;
      }
    }
    if (changed) {
      state.view = { ...state.view, rows: [...state.rows.values()] };
      this.#emit();
    }
  }

  #setLoading(pack: string, loading: boolean): void {
    const state = this.#state(pack);
    if (state.view.loading !== loading) {
      state.view = { ...state.view, loading };
      this.#emit();
    }
  }

  #emit(): void {
    for (const listener of this.#listeners) listener();
  }

  #loadLocal(pack: string): Promise<void> {
    const state = this.#state(pack);
    state.local ??= this.#track(
      (async () => {
        const rows = await quiet(() => this.#local.read(pack));
        if (rows != null) this.#merge(pack, rows);
      })(),
    );
    return state.local;
  }

  /** Reads this browser's rows. Idempotent per pack. */
  load(pack: string): Promise<void> {
    const state = this.#state(pack);
    state.loaded ??= this.#track(
      (async () => {
        await this.#loadLocal(pack);
        this.#setLoading(pack, false);
      })(),
    );
    return state.loaded;
  }

  /** A finished verse: in memory now, then IndexedDB. */
  record(row: VerseRow): void {
    const clean = toVerseRow(row);
    this.#merge(clean.pack, [clean]);
    this.#track(quiet(() => this.#local.put([clean])));
  }

  rows(pack: string): readonly VerseRow[] {
    return this.#state(pack).view.rows;
  }

  view(pack: string): ReadProgressView {
    return this.#state(pack).view;
  }

  subscribe = (listener: () => void): (() => void) => {
    this.#listeners.add(listener);
    return () => {
      this.#listeners.delete(listener);
    };
  };

  /** Resolves once every storage write started so far has finished. */
  async settled(): Promise<void> {
    while (this.#pending.size > 0) {
      await Promise.allSettled([...this.#pending]);
    }
  }
}

/** The page's one progress store. */
export const readProgress = new ReadProgressStore();

/** The active pack's rows, live: every component reading them re-renders when a verse is finished. */
export function useReadProgress(pack: Pack): ReadProgressView {
  useEffect(() => {
    void readProgress.load(pack.id);
  }, [pack]);
  const view = () => readProgress.view(pack.id);
  return useSyncExternalStore(readProgress.subscribe, view, view);
}
