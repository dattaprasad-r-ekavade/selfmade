import { DatePipe } from '@angular/common';
import {
  CdkDrag,
  CdkDragDrop,
  CdkDragHandle,
  CdkDropList,
  CdkDropListGroup,
} from '@angular/cdk/drag-drop';
import { CdkScrollable } from '@angular/cdk/scrolling';
import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  inject,
  Injector,
  OnInit,
  signal,
  Signal,
  viewChild,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Store } from '@ngrx/store';
import { DateService } from '../../core/date/date.service';
import { GlobalTrackingIntervalService } from '../../core/global-tracking-interval/global-tracking-interval.service';
import { TaskSharedActions } from '../../root-store/meta/task-shared.actions';
import { download } from '../../util/download';
import { getDbDateStrWithOffset } from '../../util/get-db-date-str';
import { uuidv7 } from '../../util/uuid-v7';
import { TaskArchiveService } from '../archive/task-archive.service';
import { GlobalConfigService } from '../config/global-config.service';
import { FocusModeService } from '../focus-mode/focus-mode.service';
import { INBOX_PROJECT } from '../project/project.const';
import { ProjectService } from '../project/project.service';
import { selectAllProjectsExceptInbox } from '../project/store/project.selectors';
import { Task } from '../tasks/task.model';
import { TaskService } from '../tasks/task.service';
import { selectAllTasks, selectCurrentTask } from '../tasks/store/task.selectors';
import { getWontDoChanges, isCompletedTask } from '../tasks/util/is-wont-do-task';
import { WorkContextType } from '../work-context/work-context.model';
import { buildHierarchy } from './selfmade-hierarchy';
import {
  getSelfmadeSlotEnd,
  getSelfmadeSlotStart,
  isSelfmadeDay,
  SELFMADE_OUTCOMES,
  SelfmadeBlock,
  SelfmadeData,
  SelfmadeMission,
  SelfmadeOutcome,
  SelfmadeSlot,
} from './selfmade.model';
import {
  getReviewBlocks,
  moveBlock,
  moveBlockToDay,
  recordOutcome,
  scheduleBlock,
  shiftDay,
} from './selfmade-planning';
import { SelfmadeStoreService } from './selfmade-store.service';

type WorkspaceTab = 'day' | 'missions' | 'waiting' | 'reviews' | 'backup';
type BlockResult = Exclude<SelfmadeOutcome, 'deferred'>;
type HierarchyKind = 'missions' | 'goals' | 'milestones';

@Component({
  selector: 'selfmade-workspace',
  templateUrl: './selfmade.component.html',
  styleUrl: './selfmade.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CdkDrag,
    CdkDragHandle,
    CdkDropList,
    CdkDropListGroup,
    CdkScrollable,
    DatePipe,
    FormsModule,
    MatButtonModule,
    RouterLink,
  ],
  providers: [SelfmadeStoreService],
  host: { '(window:focus)': 'reloadWorkspace()' },
})
export class SelfmadeComponent implements OnInit {
  private readonly _workspace = inject(SelfmadeStoreService);
  private readonly _store = inject(Store);
  private readonly _date = inject(DateService);
  private readonly _clock = inject(GlobalTrackingIntervalService);
  private readonly _archive = inject(TaskArchiveService);
  private readonly _taskService = inject(TaskService);
  private readonly _focus = inject(FocusModeService);
  private readonly _projectService = inject(ProjectService);
  private readonly _config = inject(GlobalConfigService);
  private readonly _route = inject(ActivatedRoute);
  private readonly _injector = inject(Injector);
  private readonly _blockStart = viewChild<ElementRef<HTMLInputElement>>('blockStart');
  private readonly _outcomeNote = viewChild<ElementRef<HTMLInputElement>>('outcomeNote');
  private readonly _hierarchyTitle = viewChild<ElementRef<HTMLInputElement>>('hierarchyTitle');
  private readonly _followUpOwner = viewChild<ElementRef<HTMLInputElement>>('followUpOwner');
  private readonly _response = viewChild<ElementRef<HTMLInputElement>>('response');

  readonly data = this._workspace.data;
  readonly ready = signal(false);
  readonly busy = signal(false);
  readonly error = signal('');
  readonly message = signal('');
  readonly tab = signal<WorkspaceTab>('day');
  readonly day = signal(this._date.todayStr());
  readonly dayCount = signal<1 | 7>(1);
  readonly today = this._clock.todayDateStr;
  readonly tomorrow = computed(() => shiftDay(this.today(), 1));
  readonly tasks = this._store.selectSignal(selectAllTasks);
  readonly currentTask = this._store.selectSignal(selectCurrentTask);
  readonly projects = this._store.selectSignal(selectAllProjectsExceptInbox);
  readonly linkedProjectIds = computed(
    () => new Set(this.data().projectLinks.map((link) => link.projectId)),
  );
  readonly openProjects = computed(() =>
    this.projects().filter((project) => !project.isArchived),
  );
  readonly openTasks = computed(() => this.tasks().filter((task) => !task.isDone));
  readonly archivedTasks = signal<Task[]>([]);
  readonly allKnownTasks = computed(() => {
    const byId = new Map(this.archivedTasks().map((task) => [task.id, task]));
    for (const task of this.tasks()) {
      byId.set(task.id, task);
    }
    return [...byId.values()];
  });
  readonly taskById = computed(
    () => new Map(this.allKnownTasks().map((task) => [task.id, task])),
  );
  readonly activeTaskById = computed(
    () => new Map(this.tasks().map((task) => [task.id, task])),
  );
  readonly requestedTask = computed(() =>
    this.taskById().get(this._route.snapshot.queryParamMap.get('task') ?? ''),
  );
  readonly requestedGoal = computed(() => {
    const task = this.requestedTask();
    if (!task) {
      return undefined;
    }
    const projectLink = this.data().projectLinks.find(
      (link) => link.projectId === task.projectId,
    );
    return this.data().goals.find((goal) => goal.id === projectLink?.goalId);
  });
  readonly hierarchy = computed(() =>
    buildHierarchy(this.data(), this.projects(), this.allKnownTasks()),
  );
  readonly waiting = computed(() =>
    this.data()
      .followUps.filter((entry) => entry.isWaiting)
      .sort((a, b) => a.day.localeCompare(b.day)),
  );
  readonly dueFollowUps = computed(
    () => this.waiting().filter((entry) => entry.day <= this.today()).length,
  );
  readonly clearedFollowUps = computed(() =>
    this.data().followUps.filter((entry) => !entry.isWaiting),
  );
  readonly openBlocks = computed(() =>
    this.data().blocks.filter((block) => !block.outcome),
  );
  readonly nowBlock = computed(() => {
    const now = this._clock.clockMinute() * 60_000;
    return this.openBlocks().find(
      (block) =>
        getSelfmadeSlotStart(block.slot) <= now && now < getSelfmadeSlotEnd(block.slot),
    );
  });
  readonly overdueBlocks = computed(() => {
    const now = this._clock.clockMinute() * 60_000;
    return this.openBlocks().filter((block) => getSelfmadeSlotEnd(block.slot) <= now);
  });
  readonly nextBlock = computed(() => {
    const now = this._clock.clockMinute() * 60_000;
    return this.openBlocks()
      .filter((block) => getSelfmadeSlotStart(block.slot) > now)
      .sort((a, b) => getSelfmadeSlotStart(a.slot) - getSelfmadeSlotStart(b.slot))[0];
  });
  readonly overdueTasks = computed(() => {
    const now = this._clock.clockMinute() * 60_000;
    const today = this.today();
    return this.openTasks().filter((task) =>
      task.deadlineWithTime != null
        ? task.deadlineWithTime < now
        : !!task.deadlineDay && task.deadlineDay < today,
    );
  });
  readonly tomorrowBlocks = computed(() =>
    this.openBlocks().filter((block) => block.slot.day === this.tomorrow()).length,
  );
  readonly planDays = computed(() =>
    Array.from({ length: this.dayCount() }, (_, index) => {
      const day = shiftDay(this.day(), index);
      const blocks = this.data().blocks
        .filter((block) => block.slot.day === day)
        .sort((a, b) => a.slot.start.localeCompare(b.slot.start));
      return {
        day,
        blocks,
        plannedMinutes: blocks.reduce((sum, block) => sum + block.slot.minutes, 0),
      };
    }),
  );
  readonly focusEnabled = computed(() => this._config.appFeatures().isFocusModeEnabled);
  readonly trackingEnabled = computed(
    () => this._config.appFeatures().isTimeTrackingEnabled,
  );

  readonly outcomeLabels = SELFMADE_OUTCOMES;
  readonly tabs: { id: WorkspaceTab; title: string }[] = [
    { id: 'day', title: 'Plan' },
    { id: 'missions', title: 'Missions' },
    { id: 'waiting', title: 'Waiting on' },
    { id: 'reviews', title: 'Reviews' },
    { id: 'backup', title: 'Backup' },
  ];
  readonly blockResults: BlockResult[] = ['completed', 'skipped', 'waiting', 'cancelled'];

  projectTitle = '';
  newTaskDraft = { title: '', projectId: INBOX_PROJECT.id };
  readonly inboxId = INBOX_PROJECT.id;
  missionDraft = { title: '', targetDay: '' };
  goalDraft = { missionId: '', title: '', targetDay: '' };
  projectDraft = { goalId: '', projectId: '' };
  milestoneDraft = { projectId: '', title: '', targetDay: '' };
  taskDraft = { milestoneId: '', taskId: '' };
  readonly selectedMilestone = signal('');
  readonly hierarchyEdit = signal<{ kind: HierarchyKind; id: string } | null>(null);
  hierarchyDraft = { title: '', targetDay: '' };
  readonly milestoneTasks = computed(() => {
    const milestone = this.data().milestones.find((item) => item.id === this.selectedMilestone());
    return this.tasks().filter((task) => task.projectId === milestone?.projectId);
  });

  readonly blockEditor = signal<{ id: string; defer: boolean } | null>(null);
  blockDraft = { taskId: '', start: '09:00', minutes: 30 };
  readonly closingBlock = signal<SelfmadeBlock | null>(null);
  resultDraft: {
    outcome: BlockResult;
    note: string;
    actualMinutes: number | null;
    owner: string;
    day: string;
  } = { outcome: 'completed', note: '', actualMinutes: null, owner: '', day: this.day() };
  followUpDraft = { taskId: '', owner: '', day: this.day() };
  readonly responseTaskId = signal('');
  responseText = '';

  reviewDraft = { wins: '', blockers: '', priorities: '' };
  readonly review = computed(() => this.data().reviews.find((item) => item.day === this.day()));
  readonly reviewBlocks = computed(() => this.review()?.blocks ?? getReviewBlocks(this.data().blocks, this.day()));
  readonly reviewTotals = computed(() => {
    const blocks = this.reviewBlocks();
    return {
      plannedMinutes: blocks.reduce((sum, block) => sum + block.slot.minutes, 0),
      actualBlockMinutes: blocks.reduce((sum, block) => sum + (block.actualMinutes ?? 0), 0),
      hasActualBlockMinutes: blocks.some((block) => block.actualMinutes !== undefined),
      trackedMinutes: Math.round((this.review()?.trackedMs ?? this._trackedMs(this.day())) / 60_000),
      outcomes: (Object.entries(SELFMADE_OUTCOMES) as [SelfmadeOutcome, string][]).map(
        ([outcome, title]) => ({ title, count: blocks.filter((block) => block.outcome === outcome).length }),
      ),
      open: blocks.filter((block) => !block.outcome && !block.movedAway).length,
      moved: blocks.filter((block) => !block.outcome && block.movedAway).length,
    };
  });
  readonly reviewDays = computed(() => this.data().reviews.map((review) => review.day).sort().reverse());
  readonly weeklyProgress = computed(() => {
    const day = this.day();
    const weekday = new Date(`${day}T12:00:00`).getDay();
    const weekStart = shiftDay(day, -((weekday + 6) % 7));
    const weekEnd = shiftDay(weekStart, 6);
    const offset = this._date.getStartOfNextDayDiffMs();
    return this.data().goals.map((goal) => {
      const projectIds = new Set(this.data().projectLinks.filter((link) => link.goalId === goal.id).map((link) => link.projectId));
      const count = this.allKnownTasks().filter((task) => {
        if (!projectIds.has(task.projectId) || !task.doneOn || !isCompletedTask(task)) {
          return false;
        }
        const doneDay = getDbDateStrWithOffset(task.doneOn, offset);
        return weekStart <= doneDay && doneDay <= weekEnd;
      }).length;
      return { goal, count };
    });
  });
  readonly backupFile = signal<File | null>(null);
  confirmRestore = false;

  async ngOnInit(): Promise<void> {
    await this._run(async () => {
      await this._workspace.load();
      const taskId = this._route.snapshot.queryParamMap.get('task');
      if (taskId && this.activeTaskById().get(taskId)?.isDone === false) {
        this.blockDraft.taskId = taskId;
      }
      this.ready.set(true);
      await this._refreshArchive();
    });
  }

  async reloadWorkspace(): Promise<void> {
    if (this.ready() && !this.busy()) {
      try {
        await this._workspace.load();
      } catch {
        this.error.set('Selfmade could not reload the workspace.');
      }
    }
  }

  setDay(value: string): void {
    if (isSelfmadeDay(value)) {
      this.day.set(value);
    }
  }

  changeDay(amount: number): void {
    this.setDay(shiftDay(this.day(), amount));
  }

  async selectTab(tab: WorkspaceTab): Promise<void> {
    this.tab.set(tab);
    this.error.set('');
    this.message.set('');
    if (tab === 'missions' || tab === 'reviews') {
      await this._run(() => this._refreshArchive());
    }
  }

  async addMission(): Promise<void> {
    const draft = { ...this.missionDraft };
    await this._run(async () => {
      const title = this._requiredTitle(draft.title, draft.targetDay);
      const id = uuidv7();
      await this._workspace.update((data) => data.missions.push({ id, title, targetDay: draft.targetDay }));
      this.goalDraft.missionId = id;
      this.missionDraft = { title: '', targetDay: '' };
    });
  }

  async addGoal(): Promise<void> {
    const draft = { ...this.goalDraft };
    await this._run(async () => {
      const title = this._requiredTitle(draft.title, draft.targetDay);
      const id = uuidv7();
      await this._workspace.update((data) => {
        if (!data.missions.some((mission) => mission.id === draft.missionId)) {
          throw new Error('Choose an existing mission.');
        }
        data.goals.push({ ...draft, id, title });
      });
      this.projectDraft.goalId = id;
      this.goalDraft = { ...draft, title: '', targetDay: '' };
    });
  }

  async linkProject(): Promise<void> {
    const link = { ...this.projectDraft };
    await this._run(async () => {
      if (!this.openProjects().some((project) => project.id === link.projectId)) {
        throw new Error('Choose an active project.');
      }
      await this._workspace.update((data) => {
        if (!data.goals.some((goal) => goal.id === link.goalId)) {
          throw new Error('Choose an existing goal.');
        }
        data.projectLinks = data.projectLinks.filter((entry) => entry.projectId !== link.projectId);
        data.projectLinks.push(link);
      });
      this.milestoneDraft.projectId = link.projectId;
      this.message.set('Project linked.');
    });
  }

  createProject(): void {
    const title = this.projectTitle.trim();
    if (!title) {
      return;
    }
    this.projectDraft.projectId = this._projectService.add({ title });
    this.projectTitle = '';
  }

  createTask(): void {
    const { title, projectId } = this.newTaskDraft;
    if (
      !title.trim() ||
      (projectId !== INBOX_PROJECT.id && !this.openProjects().some((project) => project.id === projectId))
    ) {
      return;
    }
    const workContextType = WorkContextType.PROJECT;
    const task = this._taskService.createNewTaskWithDefaults({
      title: title.trim(),
      workContextType,
      workContextId: projectId,
    });
    this._store.dispatch(TaskSharedActions.addTask({
      task,
      workContextType,
      workContextId: projectId,
      isAddToBacklog: false,
      isAddToBottom: false,
      isIgnoreShortSyntax: true,
    }));
    this.newTaskDraft.title = '';
    if (!this.blockEditor()) {
      this.blockDraft.taskId = task.id;
    }
  }

  async addMilestone(): Promise<void> {
    const draft = { ...this.milestoneDraft };
    await this._run(async () => {
      const title = this._requiredTitle(draft.title, draft.targetDay);
      const id = uuidv7();
      await this._workspace.update((data) => {
        if (!data.projectLinks.some((link) => link.projectId === draft.projectId)) {
          throw new Error('Choose a project linked to a goal.');
        }
        data.milestones.push({ ...draft, id, title });
      });
      this.chooseMilestone(id);
      this.milestoneDraft = { ...draft, title: '', targetDay: '' };
    });
  }

  chooseMilestone(id: string): void {
    this.selectedMilestone.set(id);
    this.taskDraft = { milestoneId: id, taskId: '' };
  }

  async linkTask(): Promise<void> {
    const link = { ...this.taskDraft };
    await this._run(async () => {
      const task = this.activeTaskById().get(link.taskId);
      if (!task) {
        throw new Error('Choose an existing task.');
      }
      await this._workspace.update((data) => {
        const milestone = data.milestones.find((item) => item.id === link.milestoneId);
        if (milestone?.projectId !== task.projectId) {
          throw new Error('Choose a milestone in the same project as the task.');
        }
        data.taskLinks = data.taskLinks.filter((entry) => entry.taskId !== task.id);
        data.taskLinks.push(link);
      });
      this.message.set('Task linked.');
      this.taskDraft.taskId = '';
    });
  }

  editHierarchy(kind: HierarchyKind, item: SelfmadeMission): void {
    this.hierarchyDraft = { title: item.title, targetDay: item.targetDay };
    this.hierarchyEdit.set({ kind, id: item.id });
    this._focusInput(this._hierarchyTitle);
  }

  async saveHierarchyEdit(): Promise<void> {
    const edit = this.hierarchyEdit();
    const { title, targetDay } = this.hierarchyDraft;
    if (!edit) {
      return;
    }
    await this._run(async () => {
      const updatedTitle = this._requiredTitle(title, targetDay);
      await this._workspace.update((data) => {
        const item = data[edit.kind].find((entry) => entry.id === edit.id);
        if (!item) {
          throw new Error('This item is no longer in the workspace.');
        }
        item.title = updatedTitle;
        item.targetDay = targetDay;
      });
      this.hierarchyEdit.set(null);
    });
  }

  async saveBlock(): Promise<void> {
    const editor = this.blockEditor();
    const slot: SelfmadeSlot = {
      day: this.day(),
      start: this.blockDraft.start,
      minutes: this.blockDraft.minutes,
    };
    const task = this.activeTaskById().get(this.blockDraft.taskId);
    await this._run(async () => {
      if (!editor && (!task || task.isDone)) {
        throw new Error('Choose an open task.');
      }
      await this._workspace.update((data) => {
        const now = Date.now();
        if (editor) {
          moveBlock(data, editor.id, slot, now, editor.defer);
        } else if (task) {
          scheduleBlock(data, task, slot, now);
        }
      });
      this.resetBlockEditor();
    });
  }

  editBlock(block: SelfmadeBlock, defer: boolean): void {
    this.blockEditor.set({ id: block.id, defer });
    this.blockDraft = {
      taskId: block.taskId,
      start: block.slot.start,
      minutes: block.slot.minutes,
    };
    const nextDay = shiftDay(block.slot.day, 1);
    this.day.set(defer ? (nextDay < this.today() ? this.today() : nextDay) : block.slot.day);
    this._focusInput(this._blockStart);
  }

  resetBlockEditor(): void {
    this.blockEditor.set(null);
    this.blockDraft = { taskId: '', start: '09:00', minutes: 30 };
  }

  async dropBlock(event: CdkDragDrop<string, string, SelfmadeBlock>): Promise<void> {
    const block = event.item.data;
    const day = event.container.data;
    if (event.previousContainer === event.container || !event.isPointerOverContainer) {
      return;
    }
    await this._run(() =>
      this._workspace.update((data) => moveBlockToDay(data, block.id, day, Date.now())),
    );
  }

  startFocus(block: SelfmadeBlock): void {
    const task = this.activeTaskById().get(block.taskId);
    if (!task || task.isDone) {
      return;
    }
    if (!this._focus.tryStartSessionForTask(task)) {
      this._focus.openOverlay();
    }
  }

  toggleTracking(taskId: string): void {
    if (this.currentTask()?.id === taskId) {
      this._taskService.setCurrentId(null);
    } else if (this.activeTaskById().get(taskId)?.isDone === false) {
      this._taskService.setCurrentId(taskId);
    }
  }

  finishTask(taskId: string, cancel = false): void {
    const task = this.activeTaskById().get(taskId);
    if (!task || task.isDone) {
      return;
    }
    if (cancel) {
      this._taskService.update(taskId, getWontDoChanges(Date.now()));
    } else {
      this._taskService.setDone(taskId);
    }
  }

  planTask(taskId: string): void {
    if (this.activeTaskById().get(taskId)?.isDone === false) {
      this.tab.set('day');
      this.resetBlockEditor();
      this.blockDraft.taskId = taskId;
      this._focusInput(this._blockStart);
    }
  }

  editOutcome(block: SelfmadeBlock): void {
    this.closingBlock.set(block);
    const followUp = this.waiting().find((entry) => entry.taskId === block.taskId);
    this.resultDraft = {
      outcome: 'completed',
      note: '',
      actualMinutes: null,
      owner: followUp?.owner ?? '',
      day: followUp?.day ?? this.tomorrow(),
    };
    this._focusInput(this._outcomeNote);
  }

  async saveOutcome(): Promise<void> {
    const block = this.closingBlock();
    if (!block) {
      return;
    }
    const draft = { ...this.resultDraft };
    await this._run(async () => {
      await this._workspace.update((data) => {
        recordOutcome(
          data,
          block.id,
          draft.outcome,
          Date.now(),
          draft.note,
          draft.actualMinutes,
        );
        if (draft.outcome === 'waiting') {
          this._upsertFollowUp(data, block.taskId, block.title, draft.owner, draft.day);
        }
      });
      this.closingBlock.set(null);
    });
  }

  async saveFollowUp(): Promise<void> {
    const draft = { ...this.followUpDraft };
    await this._run(async () => {
      const task = this.taskById().get(draft.taskId);
      if (!task) {
        throw new Error('Choose an existing task.');
      }
      await this._workspace.update((data) =>
        this._upsertFollowUp(data, task.id, task.title, draft.owner, draft.day),
      );
      this.followUpDraft = { taskId: '', owner: '', day: this.today() };
    });
  }

  prepareFollowUp(taskId: string): void {
    const entry = this.waiting().find((followUp) => followUp.taskId === taskId);
    if (entry) {
      this.followUpDraft = { taskId, owner: entry.owner, day: entry.day };
      this._focusInput(this._followUpOwner);
    }
  }

  beginResponse(taskId: string): void {
    this.responseTaskId.set(taskId);
    this.responseText = '';
    if (taskId) {
      this._focusInput(this._response);
    }
  }

  async editFollowUp(taskId: string, resolve: boolean): Promise<void> {
    const note = this.responseText.trim();
    await this._run(async () => {
      if (!resolve && !note) {
        throw new Error('Enter a response before saving.');
      }
      await this._workspace.update((data) => {
        const entry = data.followUps.find((followUp) => followUp.taskId === taskId);
        if (!entry?.isWaiting) {
          throw new Error('This follow-up was already cleared.');
        }
        if (note && this.responseTaskId() === taskId) {
          entry.responses.push({ at: Date.now(), text: note });
        }
        if (resolve) {
          entry.isWaiting = false;
        }
      });
      this.responseTaskId.set('');
      this.responseText = '';
    });
  }

  async saveReview(): Promise<void> {
    const day = this.day();
    const draft = { ...this.reviewDraft };
    await this._run(async () => {
      if (day > this.today()) {
        throw new Error('Choose today or an earlier date.');
      }
      await this._refreshArchive();
      const trackedMs = this._trackedMs(day);
      await this._workspace.update((data) => {
        if (data.reviews.some((review) => review.day === day)) {
          throw new Error('A review already exists for this day.');
        }
        data.reviews.push(structuredClone({
          day,
          savedAt: Date.now(),
          blocks: getReviewBlocks(data.blocks, day),
          trackedMs,
          pendingFollowUps: data.followUps.filter((entry) => entry.isWaiting),
          wins: draft.wins.trim(),
          blockers: draft.blockers.trim(),
          priorities: draft.priorities.trim(),
        }));
      });
      this.reviewDraft = { wins: '', blockers: '', priorities: '' };
    });
  }

  rollOver(block: SelfmadeBlock): void {
    this.tab.set('day');
    this.editBlock(block, true);
    if (this.day() < this.tomorrow()) {
      this.day.set(this.tomorrow());
    }
  }

  async exportReview(): Promise<void> {
    const review = this.review();
    if (!review) {
      return;
    }
    await this._run(async () => {
      const blocks = review.blocks.map((block) => {
        const state = block.outcome
          ? SELFMADE_OUTCOMES[block.outcome]
          : block.movedAway
            ? 'Rescheduled'
            : 'Unresolved';
        const actual = block.actualMinutes === undefined
          ? ''
          : ` · ${block.actualMinutes} min actual`;
        return `${block.slot.start} · ${block.title} · ${block.slot.minutes} min planned${actual} · ${state}`;
      });
      const followUps = review.pendingFollowUps.map(
        (entry) => `${entry.day} · ${entry.title} · ${entry.owner}`,
      );
      const text = [
        `Selfmade daily review · ${review.day}`,
        `${Math.round(review.trackedMs / 60_000)} minutes tracked`,
        '',
        'Time blocks',
        ...blocks,
        '',
        'Pending follow-ups',
        ...followUps,
        '',
        'Wins',
        review.wins,
        '',
        'Blockers',
        review.blockers,
        '',
        'Tomorrow’s priorities',
        review.priorities,
      ].join('\n');
      await download(`selfmade-review-${review.day}.txt`, text);
    });
  }

  async exportWorkspace(): Promise<void> {
    await this._run(async () => {
      await this._workspace.load();
      const result = await download(`selfmade-${this.today()}.json`, JSON.stringify(this.data(), null, 2));
      if (!result.wasCanceled) {
        this.message.set('Selfmade backup exported.');
      }
    });
  }

  chooseBackup(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.backupFile.set(input.files?.[0] ?? null);
    this.confirmRestore = false;
  }

  async restoreWorkspace(): Promise<void> {
    const file = this.backupFile();
    if (!file || !this.confirmRestore) {
      return;
    }
    await this._run(async () => {
      await this._workspace.restore(await file.text());
      this.ready.set(true);
      this.backupFile.set(null);
      this.confirmRestore = false;
      this.message.set('Selfmade backup restored.');
    });
  }

  private _requiredTitle(raw: string, targetDay: string): string {
    const title = raw.trim();
    if (!title || (targetDay && !isSelfmadeDay(targetDay))) {
      throw new Error('Enter a title and a valid target date if needed.');
    }
    return title;
  }

  private _focusInput(target: Signal<ElementRef<HTMLInputElement> | undefined>): void {
    afterNextRender(() => target()?.nativeElement.focus(), { injector: this._injector });
  }

  private _upsertFollowUp(
    data: SelfmadeData,
    taskId: string,
    title: string,
    rawOwner: string,
    day: string,
  ): void {
    const owner = rawOwner.trim();
    if (!owner || !isSelfmadeDay(day)) {
      throw new Error('Enter a next-action owner and a valid follow-up date.');
    }
    const current = data.followUps.find((entry) => entry.taskId === taskId);
    data.followUps = data.followUps.filter((entry) => entry.taskId !== taskId);
    data.followUps.push({ taskId, title, owner, day, isWaiting: true, responses: current?.responses ?? [] });
  }

  private _trackedMs(day: string): number {
    return this.allKnownTasks().reduce((sum, task) => sum + (task.timeSpentOnDay?.[day] ?? 0), 0);
  }

  private async _refreshArchive(): Promise<void> {
    const archive = await this._archive.load();
    this.archivedTasks.set(Object.values(archive.entities).filter((task): task is Task => task != null));
  }

  private async _run(action: () => Promise<void>): Promise<void> {
    if (this.busy()) {
      return;
    }
    this.busy.set(true);
    this.error.set('');
    this.message.set('');
    try {
      await action();
    } catch (error) {
      this.error.set(error instanceof Error ? error.message : 'Selfmade could not save this change.');
    } finally {
      this.busy.set(false);
    }
  }
}
