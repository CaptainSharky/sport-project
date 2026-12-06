import type { SetResult, WorkoutExercise, WorkoutSet } from '../../../shared/api/trainingTypes';

export const TEST_BLOCK = 1;
export const WORK_BLOCK = 2;

export function orderedSets(exercise: WorkoutExercise) {
  return [...exercise.sets].sort((a, b) => a.blockNumber - b.blockNumber || a.setNumber - b.setNumber);
}

export function exerciseStage(exercise: WorkoutExercise): 'test' | 'rpe' | 'work' {
  if (exercise.status === 'COMPLETED' || exercise.status === 'SKIPPED') return 'work';
  const tests = exercise.sets.filter(set => set.blockNumber === TEST_BLOCK);
  if (tests.some(set => set.status !== 'COMPLETED')) return 'test';
  if (tests.length && exercise.checkpointRpe === null) return 'rpe';
  return 'work';
}

// The exercise catalog only exposes id and name. The server uses this same catalog name.
export function usesBodyWeight(name: string) {
  return name === 'Подтягивания (собственный вес)';
}

export function plannedSet(set: WorkoutSet, bodyWeight: boolean) {
  const weight = set.plannedWeight !== null ? `${set.plannedWeight} кг` : set.plannedWeightText?.trim() || (bodyWeight ? 'Свой вес' : '—');
  const reps = set.plannedReps !== null ? `${set.plannedReps} повт.` : set.plannedRepsText?.trim() || '—';
  return `${weight} × ${reps}`;
}

export function setHasPlan(set: WorkoutSet, bodyWeight: boolean) {
  const hasWeight = bodyWeight || set.plannedWeight !== null || Boolean(set.plannedWeightText?.trim());
  const hasReps = set.plannedReps !== null || Boolean(set.plannedRepsText?.trim());
  return hasWeight && hasReps;
}

export function availableSet(exercise: WorkoutExercise) {
  if (exercise.status === 'SKIPPED' || exerciseStage(exercise) === 'rpe') return undefined;
  const next = orderedSets(exercise).find(set => set.status !== 'COMPLETED');
  return next?.status === 'PENDING' && setHasPlan(next, usesBodyWeight(exercise.exerciseName)) ? next : undefined;
}

export function parseActualSet(weight: string, repetitions: string, bodyWeight: boolean): SetResult | null {
  const actualWeight = weight.trim() === '' ? null : Number(weight.replace(',', '.'));
  const actualReps = Number(repetitions);
  if (actualWeight === null ? !bodyWeight : !validWeight(actualWeight)) return null;
  if (!Number.isInteger(actualReps) || actualReps < 1 || actualReps > 2_147_483_647) return null;
  return { actualWeight, actualReps };
}

export function validWeight(weight: number) {
  return Number.isFinite(weight) && weight >= 0 && weight <= 999999.99 && Number(weight.toFixed(2)) === weight;
}
