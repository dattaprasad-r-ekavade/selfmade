import { getDbDateStr } from '../../util/get-db-date-str';
import { uuidv7 } from '../../util/uuid-v7';
import {
  getSelfmadeSlotEnd,
  getSelfmadeSlotStart,
  isSelfmadeSlot,
  SelfmadeBlock,
  SelfmadeData,
  SelfmadeOutcome,
  SelfmadeReviewBlock,
  SelfmadeSlot,
} from './selfmade.model';

export const shiftDay = (day: string, count: number): string => {
  const date = new Date(`${day}T12:00:00`);
  date.setDate(date.getDate() + count);
  return getDbDateStr(date);
};

export const scheduleBlock = (
  data: SelfmadeData,
  task: { id: string; title: string },
  slot: SelfmadeSlot,
  at: number,
): void => {
  checkSlot(data, slot);
  data.blocks.push({
    id: uuidv7(),
    taskId: task.id,
    title: task.title,
    slot,
    events: [{ at, kind: 'scheduled', slot }],
  });
};

export const moveBlock = (
  data: SelfmadeData,
  blockId: string,
  slot: SelfmadeSlot,
  at: number,
  defer = false,
): void => {
  const block = openBlock(data, blockId);
  checkSlot(data, slot, block.id);
  if (
    slot.day === block.slot.day &&
    slot.start === block.slot.start &&
    slot.minutes === block.slot.minutes
  ) {
    throw new Error('Choose a different time or duration.');
  }
  if (defer && getSelfmadeSlotStart(slot) <= getSelfmadeSlotStart(block.slot)) {
    throw new Error('Choose a later time to defer this block.');
  }
  if (defer) {
    block.events.push({ at, kind: 'deferred', slot: block.slot });
  }
  block.events.push({ at, kind: 'rescheduled', slot });
  block.slot = slot;
};

export const moveBlockToDay = (
  data: SelfmadeData,
  blockId: string,
  day: string,
  at: number,
): void => {
  const block = openBlock(data, blockId);
  moveBlock(data, blockId, { ...block.slot, day }, at);
};

export const recordOutcome = (
  data: SelfmadeData,
  blockId: string,
  outcome: Exclude<SelfmadeOutcome, 'deferred'>,
  at: number,
  note: string,
  actualMinutes: number | null,
): void => {
  const block = openBlock(data, blockId);
  const details = note.trim();
  if (outcome === 'skipped' && !details) {
    throw new Error('Enter a reason for skipping this block.');
  }
  if (
    actualMinutes !== null &&
    (!Number.isInteger(actualMinutes) || actualMinutes < 0 || actualMinutes > 1440)
  ) {
    throw new Error('Enter actual time as a whole number of minutes from 0 to 1440.');
  }
  block.events.push({ at, kind: outcome, slot: block.slot, note: details || undefined });
  block.outcome = outcome;
  block.actualMinutes = actualMinutes ?? undefined;
};

// A review includes tasks moved away from the day and preserves all their earlier slots.
export const getReviewBlocks = (
  blocks: SelfmadeBlock[],
  day: string,
): SelfmadeReviewBlock[] =>
  blocks.flatMap((block) => {
    const lastEvent = [...block.events].reverse().find((event) => event.slot.day === day);
    if (!lastEvent) {
      return [];
    }
    const movedAway = block.slot.day !== day;
    const outcome = movedAway
      ? lastEvent.kind === 'deferred'
        ? lastEvent.kind
        : undefined
      : block.outcome;
    return [{
      ...block,
      slot: lastEvent.slot,
      outcome,
      movedAway,
      actualMinutes: movedAway ? undefined : block.actualMinutes,
    }];
  });

const openBlock = (data: SelfmadeData, blockId: string): SelfmadeBlock => {
  const block = data.blocks.find((entry) => entry.id === blockId);
  if (!block || block.outcome) {
    throw new Error('This block is already closed or has been removed.');
  }
  return block;
};

const checkSlot = (data: SelfmadeData, slot: SelfmadeSlot, exceptId?: string): void => {
  if (!isSelfmadeSlot(slot)) {
    throw new Error('Choose a valid start and duration within one calendar day.');
  }
  const start = getSelfmadeSlotStart(slot);
  const end = getSelfmadeSlotEnd(slot);
  const overlap = data.blocks.some(
    (block) =>
      block.id !== exceptId &&
      !block.outcome &&
      getSelfmadeSlotStart(block.slot) < end &&
      getSelfmadeSlotEnd(block.slot) > start,
  );
  if (overlap) {
    throw new Error('This time overlaps another open block.');
  }
};
