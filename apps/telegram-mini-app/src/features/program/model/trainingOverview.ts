import { ApiError } from '../../../shared/api/apiClient';
import { trainingApi } from '../../../shared/api/trainingApi';
import type { CycleResults, TrainingCycle, TrainingProgram, WorkoutSummary } from '../../../shared/api/trainingTypes';

export type TrainingOverview =
  | { stage: 'new' }
  | { stage: 'active'; cycle: TrainingCycle; program: TrainingProgram }
  | { stage: 'completed'; results: CycleResults }
  | { stage: 'unavailable' };

export function trainingWeeks(workouts: WorkoutSummary[]) {
  return [...new Set(workouts.map(workout => workout.weekNumber))].sort((a, b) => a - b);
}

export function programProgress(workouts: WorkoutSummary[]) {
  const weeks = trainingWeeks(workouts);
  const completedWeeks = weeks.filter(week => workouts.every(workout =>
    workout.weekNumber !== week || workout.status === 'COMPLETED',
  ));
  const schedule = [...workouts].sort((a, b) => a.weekNumber - b.weekNumber || a.dayNumber - b.dayNumber);
  const next = schedule.find(workout => workout.status === 'IN_PROGRESS') ?? schedule.find(workout => workout.status === 'PLANNED');
  const completedCount = workouts.filter(workout => workout.status === 'COMPLETED').length;
  return { weeks, completedWeeks, next, percent: workouts.length ? Math.round(completedCount / workouts.length * 100) : 0 };
}

export async function latestCompletedCycle(signal?: AbortSignal) {
  const candidates = new Map<string, number>();
  const pageSize = 100;
  for (let page = 0; ; page += 1) {
    const entries = await trainingApi.history(page, pageSize, signal);
    entries.forEach(entry => candidates.set(entry.cycleId, entry.cycleNumber));
    if (entries.length < pageSize) break;
  }
  const ordered = [...candidates].sort((a, b) => b[1] - a[1]);
  for (const [id] of ordered) {
    try {
      return await trainingApi.results(id, signal);
    } catch (error) {
      if (!(error instanceof ApiError) || ![404, 409].includes(error.status)) throw error;
    }
  }
}

export async function loadTrainingOverview(signal?: AbortSignal): Promise<TrainingOverview> {
  if (!(await trainingApi.strengthStartsExist(signal)).exists) return { stage: 'new' };
  const cycle = await trainingApi.activeCycle(signal);
  if (cycle) return { stage: 'active', cycle, program: await trainingApi.program(cycle.id, signal) };
  const results = await latestCompletedCycle(signal);
  return results ? { stage: 'completed', results } : { stage: 'unavailable' };
}

export function trainingEntry(overview: TrainingOverview) {
  switch (overview.stage) {
    case 'new': return '/setup';
    case 'completed': return `/cycle/${overview.results.cycleId}/complete`;
    case 'unavailable': return '/home';
    case 'active': {
      const { next } = programProgress(overview.program.workouts);
      return next?.status === 'IN_PROGRESS' ? `/workout/${next.workoutId}/active` : '/home';
    }
  }
}
