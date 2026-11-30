import { Injectable, signal } from '@angular/core';
import { createValidate } from 'typia';
import {
  emptySelfmadeData,
  isSelfmadeDay,
  isSelfmadeSlot,
  SelfmadeBlock,
  SelfmadeData,
} from './selfmade.model';

const DATABASE_NAME = 'SelfmadeWorkspace';
const STORE_NAME = 'workspace';
const DATA_KEY = 'selfmade';
const validate = createValidate<SelfmadeData>();

@Injectable()
export class SelfmadeStoreService {
  private readonly _data = signal<SelfmadeData>(emptySelfmadeData());
  readonly data = this._data.asReadonly();

  async load(): Promise<void> {
    this._data.set(await this._transaction());
  }

  async update(change: (data: SelfmadeData) => void): Promise<void> {
    this._data.set(await this._transaction(change));
  }

  async restore(json: string): Promise<void> {
    const restored = parseData(JSON.parse(json));
    validateReferences(restored);
    this._data.set(await this._transaction(undefined, restored));
  }

  private async _transaction(
    change?: (data: SelfmadeData) => void,
    replacement?: SelfmadeData,
  ): Promise<SelfmadeData> {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open(DATABASE_NAME, 1);
      request.onupgradeneeded = () => request.result.createObjectStore(STORE_NAME);
      request.onerror = () => reject(request.error);
      request.onsuccess = () => resolve(request.result);
    });

    try {
      return await new Promise<SelfmadeData>((resolve, reject) => {
        const mode = change || replacement ? 'readwrite' : 'readonly';
        const tx = db.transaction(STORE_NAME, mode);
        const store = tx.objectStore(STORE_NAME);
        let data = replacement ?? emptySelfmadeData();
        tx.oncomplete = () => resolve(data);
        tx.onabort = () => reject(tx.error ?? new Error('Workspace update was cancelled.'));
        if (replacement) {
          store.put(replacement, DATA_KEY);
          return;
        }
        const request = store.get(DATA_KEY);
        request.onsuccess = () => {
          try {
            if (request.result !== undefined) {
              data = parseData(request.result);
            }
            if (change) {
              change(data);
              store.put(data, DATA_KEY);
            }
          } catch (error) {
            reject(error);
            tx.abort();
          }
        };
      });
    } finally {
      db.close();
    }
  }
}

const parseData = (raw: unknown): SelfmadeData => {
  const result = validate(raw);
  if (!result.success) {
    throw new Error('This file does not contain a supported Selfmade workspace.');
  }
  return result.data;
};

const validateReferences = (data: SelfmadeData): void => {
  const ids = (values: readonly string[]): Set<string> => {
    const unique = new Set(values);
    if (unique.has('') || unique.size !== values.length) {
      throw new Error('The backup contains empty or duplicate identifiers.');
    }
    return unique;
  };
  const missions = ids(data.missions.map((entry) => entry.id));
  const goals = ids(data.goals.map((entry) => entry.id));
  const projects = ids(data.projectLinks.map((entry) => entry.projectId));
  const milestones = ids(data.milestones.map((entry) => entry.id));
  ids(data.taskLinks.map((entry) => entry.taskId));
  ids(data.blocks.map((entry) => entry.id));
  ids(data.followUps.map((entry) => entry.taskId));
  ids(data.reviews.map((entry) => entry.day));
  if (
    data.goals.some((entry) => !missions.has(entry.missionId)) ||
    data.projectLinks.some((entry) => !goals.has(entry.goalId)) ||
    data.milestones.some((entry) => !projects.has(entry.projectId)) ||
    data.taskLinks.some((entry) => !milestones.has(entry.milestoneId))
  ) {
    throw new Error('The backup contains an incomplete mission hierarchy.');
  }
  const hasInvalidSlot = (block: SelfmadeBlock): boolean =>
    !isSelfmadeSlot(block.slot) || block.events.some((entry) => !isSelfmadeSlot(entry.slot));
  if (
    data.blocks.some(hasInvalidSlot) ||
    data.followUps.some((entry) => !isSelfmadeDay(entry.day)) ||
    data.reviews.some(
      (entry) =>
        !isSelfmadeDay(entry.day) ||
        entry.blocks.some(hasInvalidSlot) ||
        entry.pendingFollowUps.some((followUp) => !isSelfmadeDay(followUp.day)),
    ) ||
    [...data.missions, ...data.goals, ...data.milestones].some(
      (entry) => entry.targetDay && !isSelfmadeDay(entry.targetDay),
    )
  ) {
    throw new Error('The backup contains an invalid date or time block.');
  }
};
