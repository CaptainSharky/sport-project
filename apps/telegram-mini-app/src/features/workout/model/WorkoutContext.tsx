import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { Outlet, useLocation, useParams } from 'react-router-dom';
import { trainingApi } from '../../../shared/api/trainingApi';
import type { SetResult } from '../../../shared/api/trainingTypes';
import { useApiResource } from '../../../shared/api/useApiResource';
import { confirmedWrite } from '../../../shared/api/writeConfirmation';
import { RequestStatus } from '../../../shared/ui/RequestStatus';
import { WorkoutShell } from '../../../shared/ui/WorkoutShell';
import { availableSet, exerciseStage } from './workoutFlow';

function useWorkoutState(workoutId: string) {
  const resource = useApiResource(workoutId, signal => trainingApi.workout(workoutId, signal));
  const [rest, setRest] = useState<{ until: number; exerciseId: string; block: number } | null>(null);
  const { pathname } = useLocation();
  const read = () => trainingApi.workout(workoutId);

  useEffect(() => {
    if (!pathname.endsWith('/rest')) setRest(null);
  }, [pathname]);

  async function start() {
    resource.replace(await confirmedWrite(read, () => trainingApi.startWorkout(workoutId), data => data.status === 'IN_PROGRESS'));
  }

  async function saveSet(exerciseId: string, setId: string, result: SetResult) {
    let block = 0;
    const data = await confirmedWrite(read, () => trainingApi.saveSet(setId, result), current => {
      const exercise = current.exercises.find(exercise => exercise.id === exerciseId);
      const set = exercise?.sets.find(set => set.id === setId);
      if (!set || !exercise) throw new Error('Подход больше недоступен.');
      block = set.blockNumber;
      if (set.status === 'COMPLETED') {
        if (set.actualWeight === result.actualWeight && set.actualReps === result.actualReps) return true;
        resource.replace(current);
        throw new Error('Подход уже сохранён с другими значениями.');
      }
      if (current.status !== 'IN_PROGRESS' || availableSet(exercise)?.id !== setId) {
        resource.replace(current);
        throw new Error('Этот подход пока недоступен. Проверь порядок подходов и расчёт плана.');
      }
      return false;
    });
    resource.replace(data);
    setRest({ until: Date.now() + 180_000, exerciseId, block });
  }

  async function saveRpe(exerciseId: string, rpe: number) {
    const data = await confirmedWrite(read, () => trainingApi.saveRpe(exerciseId, rpe), current => {
      const exercise = current.exercises.find(exercise => exercise.id === exerciseId);
      if (!exercise) throw new Error('Упражнение больше недоступно.');
      if (exercise.checkpointRpe === rpe) return true;
      if (current.status !== 'IN_PROGRESS' || exerciseStage(exercise) !== 'rpe') {
        resource.replace(current);
        throw new Error('Ввод RPE сейчас недоступен.');
      }
      return false;
    });
    resource.replace(data);
  }

  return { resource, rest, start, saveSet, saveRpe };
}

const WorkoutContext = createContext<ReturnType<typeof useWorkoutState> | null>(null);

function WorkoutProvider({ workoutId, children }: { workoutId: string; children: ReactNode }) {
  const state = useWorkoutState(workoutId);
  if (!state.resource.data) {
    return <WorkoutShell><RequestStatus {...state.resource} /></WorkoutShell>;
  }
  return <WorkoutContext.Provider value={state}>{children}</WorkoutContext.Provider>;
}

export function WorkoutRoute() {
  const { workoutId = '' } = useParams();
  return <WorkoutProvider key={workoutId} workoutId={workoutId}><Outlet /></WorkoutProvider>;
}

export function useWorkout() {
  const state = useContext(WorkoutContext);
  if (!state?.resource.data) throw new Error('Тренировка ещё не загружена.');
  return { ...state, workout: state.resource.data };
}
