import { TRAINING_BASE_URL } from './apiConfig';
import { ApiError, requestJson } from './apiClient';
import { getVerifiedSession } from './authSession';
import type {
  CycleResults, Exercise, ExerciseProgress, RoundingSetting, SetResult, StrengthStart,
  StrengthStartInput, TrainingCycle, TrainingProgram, WorkoutCompletion, WorkoutDetails,
  WorkoutHistoryEntry,
} from './trainingTypes';

async function trainingRequest<T>(path: string, options: RequestInit = {}) {
  const session = getVerifiedSession();
  if (!TRAINING_BASE_URL) throw new ApiError(0, 'Укажи адрес Smart Training Service в конфигурации приложения.', 'MISSING_TRAINING_URL');
  const signal = options.signal ? AbortSignal.any([options.signal, session.signal]) : session.signal;
  return requestJson<T>(`${TRAINING_BASE_URL}/api${path}`, {
    ...options,
    headers: { 'X-User-Id': session.userId },
    signal,
  });
}

const cyclePath = (id: string) => `/training-cycles/${encodeURIComponent(id)}`;
const workoutPath = (id: string) => `/workouts/${encodeURIComponent(id)}`;

function send<T>(path: string, method: 'POST' | 'PATCH', body?: object) {
  return trainingRequest<T>(path, { method, body: body && JSON.stringify(body) });
}

export const trainingApi = {
  exercises: (signal?: AbortSignal) => trainingRequest<Exercise[]>('/exercises', { signal }),
  strengthStartsExist: (signal?: AbortSignal) => trainingRequest<{ exists: boolean }>('/strength-starts/exists', { signal }),
  activeCycle: (signal?: AbortSignal) => trainingRequest<TrainingCycle | undefined>('/training-cycles/active', { signal }),
  createCycle: (strengthStartRequests: StrengthStartInput[]) =>
    send<TrainingCycle>('/training-cycles', 'POST', { strengthStartRequests }),
  completeCycle: (id: string) => send<void>(`${cyclePath(id)}/complete`, 'PATCH'),
  program: (id: string, signal?: AbortSignal) => trainingRequest<TrainingProgram>(`${cyclePath(id)}/workouts`, { signal }),
  results: (id: string, signal?: AbortSignal) => trainingRequest<CycleResults>(`${cyclePath(id)}/results`, { signal }),
  strengthStarts: (id: string, signal?: AbortSignal) => trainingRequest<StrengthStart[]>(`${cyclePath(id)}/strength-starts`, { signal }),
  updateStrengthStarts: (id: string, strengthStartRequests: StrengthStartInput[]) =>
    send<void>(`${cyclePath(id)}/strength-starts`, 'PATCH', { strengthStartRequests }),
  workout: (id: string, signal?: AbortSignal) => trainingRequest<WorkoutDetails>(workoutPath(id), { signal }),
  startWorkout: (id: string) => send<void>(`${workoutPath(id)}/start`, 'POST'),
  completeWorkout: (id: string) => send<WorkoutCompletion>(`${workoutPath(id)}/complete`, 'POST'),
  saveSet: (id: string, result: SetResult) => send<void>(`/workout-sets/${encodeURIComponent(id)}`, 'PATCH', result),
  saveRpe: (id: string, rpe: number) => send<void>(`/workout-exercises/${encodeURIComponent(id)}/rpe`, 'POST', { rpe }),
  history: (page: number, size: number, signal?: AbortSignal) =>
    trainingRequest<WorkoutHistoryEntry[]>(`/workouts/history?${new URLSearchParams({ page: String(page), size: String(size) })}`, { signal }),
  progress: (id: number, cycleId?: string, signal?: AbortSignal) => trainingRequest<ExerciseProgress>(
    `/progress/exercises/${id}${cycleId ? `?${new URLSearchParams({ cycleId })}` : ''}`, { signal },
  ),
  roundingSettings: (signal?: AbortSignal) => trainingRequest<RoundingSetting[]>('/rounding-settings', { signal }),
  updateRounding: (exerciseId: number, roundingStep: number) =>
    send<void>(`/rounding-settings/${exerciseId}`, 'PATCH', { roundingStep }),
};
