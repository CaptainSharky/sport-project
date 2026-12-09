import {
  getActiveTrainingCycle,
  getTrainingProgram,
  getWorkoutDetails,
} from '../../../shared/api/trainingApi';

export interface LiveHomeProgram {
  title: string;
  currentWeek: number;
  totalWeeks: number;
  completedWeeks: number;
  completedWeekNumbers: number[];

  nextWorkout: {
    workoutId: string;
    day: number;
    exercises: string[];
  } | null;
}

export async function loadHomeProgram(): Promise<LiveHomeProgram | null> {
  const cycle = await getActiveTrainingCycle();

  if (!cycle) return null;

  const { workouts } = await getTrainingProgram(cycle.id);

  if (workouts.length === 0) {
    throw new Error('В активном цикле нет тренировок.');
  }

  const sorted = [...workouts].sort(
    (a, b) =>
      a.weekNumber - b.weekNumber ||
      a.dayNumber - b.dayNumber,
  );

  const weeks = [
    ...new Set(sorted.map(workout => workout.weekNumber)),
  ];

  const completedWeekNumbers = weeks.filter(week =>
    sorted
      .filter(workout => workout.weekNumber === week)
      .every(workout => workout.status === 'COMPLETED'),
  );

  const next = sorted.find(
    workout => workout.status !== 'COMPLETED',
  );

  const totalWeeks = Math.max(...weeks);

  const details = next
    ? await getWorkoutDetails(next.workoutId)
    : null;

  return {
    title: 'Основной цикл',

    currentWeek: next?.weekNumber ?? totalWeeks,

    totalWeeks,

    completedWeeks: completedWeekNumbers.length,

    completedWeekNumbers,

    nextWorkout:
      next && details
        ? {
            workoutId: next.workoutId,
            day: next.dayNumber,
            exercises: [...details.exercises]
              .sort((a, b) => a.position - b.position)
              .map(exercise => exercise.exerciseName),
          }
        : null,
  };
}