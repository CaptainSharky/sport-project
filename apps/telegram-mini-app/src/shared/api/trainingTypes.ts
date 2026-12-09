export type WorkoutStatus = 'PLANNED' | 'IN_PROGRESS' | 'COMPLETED' | 'SKIPPED';

export interface Exercise {
  id: number;
  name: string;
}

export interface TrainingCycle {
  id: string;
  cycleNumber: number;
  status: 'ACTIVE' | 'COMPLETED' | 'CANCELLED';
  startedAt: string;
  completedAt: string | null;
}

export interface WorkoutSummary {
  workoutId: string;
  weekNumber: number;
  dayNumber: number;
  status: WorkoutStatus;
  exerciseCount: number;
}

export interface TrainingProgram {
  cycleId: string;
  workouts: WorkoutSummary[];
}

export interface WorkoutHistoryEntry extends WorkoutSummary {
  cycleId: string;
  cycleNumber: number;
  completedAt: string | null;
}

export interface SetResult {
  actualWeight: number | null;
  actualReps: number;
}

export interface WorkoutSet {
  id: string;
  blockNumber: number;
  setNumber: number;
  plannedWeight: number | null;
  plannedWeightText: string | null;
  plannedReps: number | null;
  plannedRepsText: string | null;
  actualWeight: number | null;
  actualReps: number | null;
  status: 'PENDING' | 'COMPLETED' | 'SKIPPED';
}

export interface WorkoutExercise {
  id: string;
  exerciseId: number;
  exerciseName: string;
  position: number;
  status: WorkoutSet['status'] | 'IN_PROGRESS';
  checkpointRpe: number | null;
  sets: WorkoutSet[];
}

export interface WorkoutDetails {
  id: string;
  weekNumber: number;
  dayNumber: number;
  status: WorkoutStatus;
  exercises: WorkoutExercise[];
}

export interface WorkoutCompletion {
  workoutId: string;
  cycleId: string;
  status: WorkoutStatus;
  cycleCompleted: boolean;
}

export interface StrengthStartInput {
  exerciseId: number;
  weight: number | null;
  repetitions: number;
}

export interface StrengthStart extends StrengthStartInput {
  exerciseName: string;
}

export interface StrengthRecommendation {
  exerciseId: number;
  exerciseName: string;
  previousWeight: number | null;
  previousReps: number;
  recommendedWeight: number | null;
  recommendedReps: number;
}

export interface CycleResults {
  cycleId: string;
  exercises: StrengthRecommendation[];
}

export interface WeeklyResult {
  weekNumber: number;
  weight: number | null;
  repetitions: number | null;
  rpe: number | null;
}

export interface ExerciseProgress {
  exerciseId: number;
  exerciseName: string;
  firstWeight: number | null;
  lastWeight: number | null;
  weightIncrease: number | null;
  weeklyProgress: WeeklyResult[];
  history: (WeeklyResult & { workoutId: string; cycleId: string; dayNumber: number; setNumber: number })[];
}

export interface RoundingSetting {
  exerciseId: number;
  roundingStep: number;
}
