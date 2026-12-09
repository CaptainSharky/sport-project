import { trainingApiRequest } from './trainingApiClient';

import type {
  CycleResults,
  Exercise,
  ExerciseProgress,
  RoundingSetting,
  SetResult,
  StrengthStart,
  StrengthStartInput,
  TrainingCycle,
  TrainingProgram,
  WorkoutCompletion,
  WorkoutDetails,
  WorkoutHistoryEntry,
} from './trainingTypes';

import type {
  UUID,
  ExerciseResponse,
  StrengthStartsExistsResponse,
  StrengthStartResponse,
  CreateTrainingCycleRequest,
  CreateTrainingCycleResponse,
  UpdateStrengthStartsRequest,
  TrainingProgramResponse,
  WorkoutDetailsResponse,
  CompleteWorkoutSetRequest,
  SubmitRpeRequest,
  WorkoutCompletionResponse,
  WorkoutHistoryResponse,
  ExerciseProgressResponse,
  RoundingSettingRequest,
  RoundingSettingResponse,
  TrainingCycleResultsResponse,
} from './trainingApiTypes';

// Получение справочника упражнений
export function getExercises() {
  return trainingApiRequest<ExerciseResponse[]>(
    '/exercises',
  );
}

// Проверка наличия стартовых силовых показателей
export function getStrengthStartsExists() {
  return trainingApiRequest<StrengthStartsExistsResponse>(
    '/strength-starts/exists',
  );
}

// Получение активного тренировочного цикла
export function getActiveTrainingCycle() {
  return trainingApiRequest<
    CreateTrainingCycleResponse | undefined
  >('/training-cycles/active');
}

// Создание тренировочного цикла
export function createTrainingCycle(
  data: CreateTrainingCycleRequest,
) {
  return trainingApiRequest<CreateTrainingCycleResponse>(
    '/training-cycles',
    {
      method: 'POST',
      body: JSON.stringify(data),
    },
  );
}

// Получение тренировочной программы
export function getTrainingProgram(cycleId: UUID) {
  return trainingApiRequest<TrainingProgramResponse>(
    `/training-cycles/${cycleId}/workouts`,
  );
}

// Получение деталей тренировки
export function getWorkoutDetails(workoutId: UUID) {
  return trainingApiRequest<WorkoutDetailsResponse>(
    `/workouts/${workoutId}`,
  );
}

// Начало тренировки
export function startWorkout(workoutId: UUID) {
  return trainingApiRequest<void>(
    `/workouts/${workoutId}/start`,
    {
      method: 'POST',
    },
  );
}

// Сохранение выполненного подхода
export function completeWorkoutSet(
  setId: UUID,
  data: CompleteWorkoutSetRequest,
) {
  return trainingApiRequest<void>(
    `/workout-sets/${setId}`,
    {
      method: 'PATCH',
      body: JSON.stringify(data),
    },
  );
}

// Сохранение RPE упражнения
export function submitRpe(
  workoutExerciseId: UUID,
  data: SubmitRpeRequest,
) {
  return trainingApiRequest<void>(
    `/workout-exercises/${workoutExerciseId}/rpe`,
    {
      method: 'POST',
      body: JSON.stringify(data),
    },
  );
}

// Завершение тренировки
export function completeWorkout(workoutId: UUID) {
  return trainingApiRequest<WorkoutCompletionResponse>(
    `/workouts/${workoutId}/complete`,
    {
      method: 'POST',
    },
  );
}

// Получение истории тренировок
export function getWorkoutHistory(
  page = 0,
  size = 20,
) {
  return trainingApiRequest<WorkoutHistoryResponse[]>(
    `/workouts/history?page=${page}&size=${size}`,
  );
}

// Получение прогресса упражнения
export function getExerciseProgress(
  exerciseId: number,
  cycleId?: UUID,
) {
  const query = cycleId
    ? `?cycleId=${encodeURIComponent(cycleId)}`
    : '';

  return trainingApiRequest<ExerciseProgressResponse>(
    `/progress/exercises/${exerciseId}${query}`,
  );
}

// Получение стартовых силовых показателей
export function getStrengthStarts(cycleId: UUID) {
  return trainingApiRequest<StrengthStartResponse[]>(
    `/training-cycles/${cycleId}/strength-starts`,
  );
}

// Изменение стартовых силовых показателей
export function updateStrengthStarts(
  cycleId: UUID,
  data: UpdateStrengthStartsRequest,
) {
  return trainingApiRequest<void>(
    `/training-cycles/${cycleId}/strength-starts`,
    {
      method: 'PATCH',
      body: JSON.stringify(data),
    },
  );
}

// Получение настроек округления веса
export async function getRoundingSettings() {
  const response = await trainingApiRequest<
    RoundingSettingResponse[] |
    { value: RoundingSettingResponse[] }
  >('/rounding-settings');

  if (Array.isArray(response)) {
    return response;
  }

  if (Array.isArray(response?.value)) {
    return response.value;
  }

  throw new Error(
    'Не удалось получить настройки округления.',
  );
}

// Изменение настройки округления веса
export function updateRoundingSetting(
  exerciseId: number,
  data: RoundingSettingRequest,
) {
  return trainingApiRequest<void>(
    `/rounding-settings/${exerciseId}`,
    {
      method: 'PATCH',
      body: JSON.stringify(data),
    },
  );
}

// Получение результатов завершённого цикла
export function getTrainingCycleResults(cycleId: UUID) {
  return trainingApiRequest<TrainingCycleResultsResponse>(
    `/training-cycles/${cycleId}/results`,
  );
}

// Завершение тренировочного цикла
export function completeTrainingCycle(cycleId: UUID) {
  return trainingApiRequest<void>(
    `/training-cycles/${cycleId}/complete`,
    {
      method: 'PATCH',
    },
  );
}

const cyclePath = (id: string) =>
  `/training-cycles/${encodeURIComponent(id)}`;

const workoutPath = (id: string) =>
  `/workouts/${encodeURIComponent(id)}`;

function send<T>(
  path: string,
  method: 'POST' | 'PATCH',
  body?: object,
) {
  return trainingApiRequest<T>(path, {
    method,
    body: body && JSON.stringify(body),
  });
}

export const trainingApi = {
  exercises: (signal?: AbortSignal) =>
    trainingApiRequest<Exercise[]>(
      '/exercises',
      { signal },
    ),

  strengthStartsExist: (signal?: AbortSignal) =>
    trainingApiRequest<{ exists: boolean }>(
      '/strength-starts/exists',
      { signal },
    ),

  activeCycle: (signal?: AbortSignal) =>
    trainingApiRequest<TrainingCycle | undefined>(
      '/training-cycles/active',
      { signal },
    ),

  createCycle: (
    strengthStartRequests: StrengthStartInput[],
  ) =>
    send<TrainingCycle>(
      '/training-cycles',
      'POST',
      { strengthStartRequests },
    ),

  completeCycle: (id: string) =>
    send<void>(
      `${cyclePath(id)}/complete`,
      'PATCH',
    ),

  program: (id: string, signal?: AbortSignal) =>
    trainingApiRequest<TrainingProgram>(
      `${cyclePath(id)}/workouts`,
      { signal },
    ),

  results: (id: string, signal?: AbortSignal) =>
    trainingApiRequest<CycleResults>(
      `${cyclePath(id)}/results`,
      { signal },
    ),

  strengthStarts: (
    id: string,
    signal?: AbortSignal,
  ) =>
    trainingApiRequest<StrengthStart[]>(
      `${cyclePath(id)}/strength-starts`,
      { signal },
    ),

  updateStrengthStarts: (
    id: string,
    strengthStartRequests: StrengthStartInput[],
  ) =>
    send<void>(
      `${cyclePath(id)}/strength-starts`,
      'PATCH',
      { strengthStartRequests },
    ),

  workout: (id: string, signal?: AbortSignal) =>
    trainingApiRequest<WorkoutDetails>(
      workoutPath(id),
      { signal },
    ),

  startWorkout: (id: string) =>
    send<void>(
      `${workoutPath(id)}/start`,
      'POST',
    ),

  completeWorkout: (id: string) =>
    send<WorkoutCompletion>(
      `${workoutPath(id)}/complete`,
      'POST',
    ),

  saveSet: (id: string, result: SetResult) =>
    send<void>(
      `/workout-sets/${encodeURIComponent(id)}`,
      'PATCH',
      result,
    ),

  saveRpe: (id: string, rpe: number) =>
    send<void>(
      `/workout-exercises/${encodeURIComponent(id)}/rpe`,
      'POST',
      { rpe },
    ),

  history: (
    page: number,
    size: number,
    signal?: AbortSignal,
  ) =>
    trainingApiRequest<WorkoutHistoryEntry[]>(
      `/workouts/history?${new URLSearchParams({
        page: String(page),
        size: String(size),
      })}`,
      { signal },
    ),

  progress: (
    id: number,
    cycleId?: string,
    signal?: AbortSignal,
  ) =>
    trainingApiRequest<ExerciseProgress>(
      `/progress/exercises/${id}${
        cycleId
          ? `?${new URLSearchParams({ cycleId })}`
          : ''
      }`,
      { signal },
    ),

  roundingSettings: (signal?: AbortSignal) =>
    trainingApiRequest<RoundingSetting[]>(
      '/rounding-settings',
      { signal },
    ),

  updateRounding: (
    exerciseId: number,
    roundingStep: number,
  ) =>
    send<void>(
      `/rounding-settings/${exerciseId}`,
      'PATCH',
      { roundingStep },
    ),
};