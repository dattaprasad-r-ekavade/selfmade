import { isValidDBDateStr } from '../../util/get-db-date-str';

export interface SelfmadeMission {
  id: string;
  title: string;
  targetDay: string;
}

export interface SelfmadeGoal extends SelfmadeMission {
  missionId: string;
}

export interface SelfmadeProjectLink {
  projectId: string;
  goalId: string;
}

export interface SelfmadeMilestone extends SelfmadeMission {
  projectId: string;
}

export interface SelfmadeTaskLink {
  taskId: string;
  milestoneId: string;
}

export interface SelfmadeSlot {
  day: string;
  start: string;
  minutes: number;
}

export const SELFMADE_OUTCOMES = {
  completed: 'Completed',
  skipped: 'Skipped',
  deferred: 'Deferred',
  waiting: 'Waiting',
  cancelled: 'Cancelled',
} as const;

export type SelfmadeOutcome = keyof typeof SELFMADE_OUTCOMES;

export interface SelfmadeBlockEvent {
  at: number;
  kind: 'scheduled' | 'rescheduled' | SelfmadeOutcome;
  slot: SelfmadeSlot;
  note?: string;
}

export interface SelfmadeBlock {
  id: string;
  taskId: string;
  title: string;
  slot: SelfmadeSlot;
  outcome?: SelfmadeOutcome;
  actualMinutes?: number;
  events: SelfmadeBlockEvent[];
}

export interface SelfmadeReviewBlock extends SelfmadeBlock {
  movedAway: boolean;
}

export interface SelfmadeFollowUp {
  taskId: string;
  title: string;
  owner: string;
  day: string;
  isWaiting: boolean;
  responses: { at: number; text: string }[];
}

export interface SelfmadeReview {
  day: string;
  savedAt: number;
  blocks: SelfmadeReviewBlock[];
  trackedMs: number;
  pendingFollowUps: SelfmadeFollowUp[];
  wins: string;
  blockers: string;
  priorities: string;
}

export interface SelfmadeData {
  version: 1;
  missions: SelfmadeMission[];
  goals: SelfmadeGoal[];
  projectLinks: SelfmadeProjectLink[];
  milestones: SelfmadeMilestone[];
  taskLinks: SelfmadeTaskLink[];
  blocks: SelfmadeBlock[];
  followUps: SelfmadeFollowUp[];
  reviews: SelfmadeReview[];
}

export const emptySelfmadeData = (): SelfmadeData => ({
  version: 1,
  missions: [],
  goals: [],
  projectLinks: [],
  milestones: [],
  taskLinks: [],
  blocks: [],
  followUps: [],
  reviews: [],
});

export const getSelfmadeSlotStart = (slot: SelfmadeSlot): number =>
  new Date(`${slot.day}T${slot.start}`).getTime();

export const getSelfmadeSlotEnd = (slot: SelfmadeSlot): number =>
  getSelfmadeSlotStart(slot) + slot.minutes * 60_000;

export const isSelfmadeDay = isValidDBDateStr;

export const isSelfmadeSlot = (slot: SelfmadeSlot): boolean => {
  const hour = Number(slot.start.slice(0, 2));
  const minute = Number(slot.start.slice(3));
  return (
    isSelfmadeDay(slot.day) &&
    /^\d{2}:\d{2}$/.test(slot.start) &&
    hour < 24 &&
    minute < 60 &&
    Number.isInteger(slot.minutes) &&
    slot.minutes > 0 &&
    hour * 60 + minute + slot.minutes <= 24 * 60
  );
};
