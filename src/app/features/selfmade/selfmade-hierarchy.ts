import { Project } from '../project/project.model';
import { Task } from '../tasks/task.model';
import { isCompletedTask } from '../tasks/util/is-wont-do-task';
import { SelfmadeData } from './selfmade.model';

export const buildHierarchy = (
  data: SelfmadeData,
  projects: readonly Project[],
  tasks: readonly Task[],
) => {
  const projectById = new Map(projects.map((project) => [project.id, project]));
  const taskById = new Map(tasks.map((task) => [task.id, task]));
  const waitingTaskIds = new Set(
    data.followUps.filter((entry) => entry.isWaiting).map((entry) => entry.taskId),
  );
  return data.missions.map((mission) => {
    const goals = data.goals
      .filter((goal) => goal.missionId === mission.id)
      .map((goal) => {
        const projects = data.projectLinks
          .filter((link) => link.goalId === goal.id)
          .flatMap((link) => {
            const project = projectById.get(link.projectId);
            if (!project) {
              return [];
            }
            const milestones = data.milestones
              .filter((milestone) => milestone.projectId === project.id)
              .map((milestone) => {
                const linkedTasks = data.taskLinks
                  .filter((taskLink) => taskLink.milestoneId === milestone.id)
                  .flatMap((taskLink) => {
                    const task = taskById.get(taskLink.taskId);
                    return task?.projectId === project.id ? [task] : [];
                  });
                const done = linkedTasks.filter(isCompletedTask).length;
                const next = linkedTasks.find(
                  (task) => !task.isDone && !waitingTaskIds.has(task.id),
                );
                return { milestone, tasks: linkedTasks, done, next };
              });
            return { project, milestones };
          });
        const milestones = projects.flatMap((entry) => entry.milestones);
        return {
          goal,
          projects,
          done: milestones.reduce((sum, entry) => sum + entry.done, 0),
          total: milestones.reduce((sum, entry) => sum + entry.tasks.length, 0),
        };
      });
    return {
      mission,
      goals,
      done: goals.reduce((sum, entry) => sum + entry.done, 0),
      total: goals.reduce((sum, entry) => sum + entry.total, 0),
    };
  });
};
