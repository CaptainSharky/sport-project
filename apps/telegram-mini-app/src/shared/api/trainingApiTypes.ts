export type UUID = string;

// Статусы тренировочного цикла
export type TrainingCycleStatus = 'ACTIVE' | 'COMPLETED';

// Статусы тренировки
export type WorkoutStatus =
  | 'PLANNED'
  | 'IN_PROGRESS'
  | 'COMPLETED';

// Статусы упражнений и подходов
export type WorkoutItemStatus =
  | 'PENDING'
  | 'IN_PROGRESS'
  | 'COMPLETED';

// Справочник упражнений
export interface ExerciseResponse {
  id: number;
  name: string;
}

// Проверка наличия стартовых силовых
export interface StrengthStartsExistsResponse {
  exists: boolean;
}

// Стартовые силовые показатели
export interface StrengthStartRequest {
  exerciseId: number;
  weight: number | null;
  repetitions: number;
}

export interface StrengthStartResponse
  extends StrengthStartRequest {
  exerciseName: string;
}

// Создание тренировочного цикла
export interface CreateTrainingCycleRequest {
  strengthStartRequests: StrengthStartRequest[];
}

// Изменение стартовых силовых
export interface UpdateStrengthStartsRequest {
  strengthStartRequests: StrengthStartRequest[];
}

// Информация о тренировочном цикле
export interface CreateTrainingCycleResponse {
  id: UUID;
  cycleNumber: number;
  status: TrainingCycleStatus;
  startedAt: string;
  completedAt: string | null;
}

// Тренировка в программе
export interface WorkoutResponse {
  workoutId: UUID;
  weekNumber: number;
  dayNumber: number;
  status: WorkoutStatus;
  exerciseCount: number;
}

// Тренировочная программа
export interface TrainingProgramResponse {
  cycleId: UUID;
  workouts: WorkoutResponse[];
}

// Информация о подходе
export interface WorkoutSetResponse {
  id: UUID;
  blockNumber: number;
  setNumber: number;
  plannedWeight: number | null;
  plannedWeightText: string | null;
  plannedReps: number | null;
  plannedRepsText: string | null;
  actualWeight: number | null;
  actualReps: number | null;
  status: WorkoutItemStatus;
}

// Упражнение внутри тренировки
export interface WorkoutExerciseResponse {
  id: UUID;
  exerciseId: number;
  exerciseName: string;
  position: number;
  status: WorkoutItemStatus;
  checkpointRpe: number | null;
  sets: WorkoutSetResponse[];
}

// Детальная информация о тренировке
export interface WorkoutDetailsResponse {
  id: UUID;
  weekNumber: number;
  dayNumber: number;
  status: WorkoutStatus;
  exercises: WorkoutExerciseResponse[];
}

// Сохранение выполненного подхода
export interface CompleteWorkoutSetRequest {
  actualWeight: number | null;
  actualReps: number;
}

// Сохранение оценки RPE
export interface SubmitRpeRequest {
  rpe: number;
}

// Завершение тренировки
export interface WorkoutCompletionResponse {
  workoutId: UUID;
  cycleId: UUID;
  status: 'COMPLETED';
  cycleCompleted: boolean;
}

// История тренировок
export interface WorkoutHistoryResponse {
  workoutId: UUID;
  cycleId: UUID;
  cycleNumber: number;
  weekNumber: number;
  dayNumber: number;
  status: 'COMPLETED';
  exerciseCount: number;
  completedAt: string | null;
}

// Прогресс упражнения по неделям
export interface WeeklyExerciseProgress {
  weekNumber: number;
  weight: number | null;
  repetitions: number;
  rpe: number | null;
}

// История выполненных подходов
export interface ExerciseProgressHistory {
  workoutId: UUID;
  cycleId: UUID;
  weekNumber: number;
  dayNumber: number;
  setNumber: number;
  weight: number | null;
  repetitions: number | null;
  rpe: number | null;
}

// Общий прогресс упражнения
export interface ExerciseProgressResponse {
  exerciseId: number;
  exerciseName: string;
  firstWeight: number | null;
  lastWeight: number | null;
  weightIncrease: number | null;
  weeklyProgress: WeeklyExerciseProgress[];
  history: ExerciseProgressHistory[];
}

// Полученная настройка округления веса
export interface RoundingSettingResponse {
  exerciseId: number;
  roundingStep: number;
}

// Изменение настройки округления веса
export interface RoundingSettingRequest {
  roundingStep: number;
}

// Рекомендованные силовые для нового цикла
export interface TrainingCycleExerciseResult {
  exerciseId: number;
  exerciseName: string;
  previousWeight: number | null;
  previousReps: number;
  recommendedWeight: number | null;
  recommendedReps: number;
}

// Результаты завершённого цикла
export interface TrainingCycleResultsResponse {
  cycleId: UUID;
  exercises: TrainingCycleExerciseResult[];
}