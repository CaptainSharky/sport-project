
import {
  createContext,
  useContext,
  useState,
  useEffect,
  type ReactNode,
} from 'react';

import {
  getWorkoutExercises,
  type SavedSet,
} from './workoutData';

type SavedWorkout = Record<number, SavedSet[]>;

type ExerciseTest = {
  testSet?: SavedSet;
  rpe?: number;
};

type WorkoutTests = Record<number, ExerciseTest>;

type GlobalExerciseTests = Record<string, ExerciseTest>;

const EXERCISE_TESTS_STORAGE_KEY =
  'smart-strength-exercise-tests-v1';

type WorkoutState = {
  selectedWeek: number;
  setSelectedWeek: (week: number) => void;

  activeDay: number;
  started: boolean;
  finished: boolean;

  saved: SavedWorkout;

  exerciseTests: WorkoutTests;

  saveTestSet: (id: number, set: SavedSet) => void;
  saveRpe: (id: number, rpe: number) => void;

  hasExerciseRpe: (id: number) => boolean;
  isExerciseDone: (id: number) => boolean;

  lastExerciseId: number;
  restUntil: number | null;

  completedWorkouts: Record<string, boolean>;

  isWorkoutDone: (week: number, day: number) => boolean;

  start: (day: number) => void;
  finish: () => void;
  finishTestWorkout: () => void;

  saveSet: (id: number, set: SavedSet) => void;
  clearRest: () => void;

  complete: boolean;
};

const WorkoutContext = createContext<WorkoutState | null>(
  null
);

export function WorkoutProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [selectedWeek, setSelectedWeek] = useState(1);
  const [activeDay, setActiveDay] = useState(3);

  const [started, setStarted] = useState(false);

  const [savedByWorkout, setSavedByWorkout] = useState<
    Record<string, SavedWorkout>
  >({});

  const [globalExerciseTests, setGlobalExerciseTests] =
    useState<GlobalExerciseTests>(() => {
      try {
        const stored = localStorage.getItem(
          EXERCISE_TESTS_STORAGE_KEY
        );

        return stored ? JSON.parse(stored) : {};
      } catch {
        return {};
      }
    });

  useEffect(() => {
    try {
      localStorage.setItem(
        EXERCISE_TESTS_STORAGE_KEY,
        JSON.stringify(globalExerciseTests)
      );
    } catch {
      // Продолжаем работу, если хранилище недоступно.
    }
  }, [globalExerciseTests]);

  const [completedWorkouts, setCompletedWorkouts] = useState<
    Record<string, boolean>
  >({});

  const [lastExerciseId, setLastExerciseId] = useState(3);

  const [restUntil, setRestUntil] = useState<number | null>(
    null
  );

  // Уникальный ключ: неделя + день тренировки.
  const workoutKey = `${selectedWeek}:${activeDay}`;

  const saved = savedByWorkout[workoutKey] ?? {};

  const exercises = getWorkoutExercises(activeDay);

  const exerciseTests: WorkoutTests = {};

  for (const exercise of exercises) {
    const test = globalExerciseTests[exercise.name];

    if (test) {
      exerciseTests[exercise.id] = test;
    }
  }

  const complete =
    exercises.length > 0 &&
    exercises.every(
      (exercise) => isExerciseDone(exercise.id)
    );

  const finished = Boolean(
    completedWorkouts[workoutKey]
  );

  function isWorkoutDone(week: number, day: number) {
    return Boolean(
      completedWorkouts[`${week}:${day}`]
    );
  }

  function start(day: number) {
    setActiveDay(day);
    setStarted(true);
    setRestUntil(null);
  }

  function finish() {
    if (!complete) return;

    setCompletedWorkouts((previous) => ({
      ...previous,
      [workoutKey]: true,
    }));

    setStarted(false);
    setRestUntil(null);
  }

  function finishTestWorkout() {
    if (selectedWeek !== 1) return;

    setCompletedWorkouts((previous) => ({
      ...previous,
      '1:1': true,
    }));

    setStarted(false);
    setRestUntil(null);
  }

  function saveTestSet(id: number, set: SavedSet) {
    const exercise = exercises.find(
      (item) => item.id === id
    );

    if (!exercise) return;

    if (hasExerciseRpe(id)) return;

    if ((saved[id]?.length ?? 0) > 0) return;

    if (
      !Number.isFinite(set.weight) ||
      !Number.isInteger(set.reps) ||
      set.weight < 0 ||
      set.reps <= 0
    ) {
      return;
    }

    setGlobalExerciseTests((previous) => ({
      ...previous,
      [exercise.name]: {
        testSet: set,
      },
    }));
  }

  function saveRpe(id: number, rpe: number) {
    const exercise = exercises.find(
      (item) => item.id === id
    );

    if (!exercise) return;

    if (!exerciseTests[id]?.testSet) return;

    if (hasExerciseRpe(id)) return;

    if ((saved[id]?.length ?? 0) > 0) return;

    if (
      !Number.isFinite(rpe) ||
      rpe < 6 ||
      rpe > 10
    ) {
      return;
    }

    setGlobalExerciseTests((previous) => ({
      ...previous,
      [exercise.name]: {
        ...previous[exercise.name],
        rpe,
      },
    }));
  }

  function hasExerciseRpe(id: number) {
    return (
      exerciseTests[id]?.testSet !== undefined &&
      exerciseTests[id]?.rpe !== undefined
    );
  }

  function isExerciseDone(id: number) {
    const exercise = exercises.find(
      (item) => item.id === id
    );

    if (!exercise) return false;

    return (
      hasExerciseRpe(id) &&
      (saved[id]?.length ?? 0) >= exercise.setCount
    );
  }

  function saveSet(id: number, set: SavedSet) {
    if (!hasExerciseRpe(id)) return;

    const exercise = exercises.find(
      (item) => item.id === id
    );

    if (!exercise) return;

    if (
      (saved[id]?.length ?? 0) >= exercise.setCount
    ) {
      return;
    }

    setSavedByWorkout((previous) => {
      const currentWorkout =
        previous[workoutKey] ?? {};

      return {
        ...previous,
        [workoutKey]: {
          ...currentWorkout,
          [id]: [
            ...(currentWorkout[id] ?? []),
            set,
          ],
        },
      };
    });

    setLastExerciseId(id);
    setRestUntil(Date.now() + 180_000);
  }

  function clearRest() {
    setRestUntil(null);
  }

  return (
    <WorkoutContext.Provider
      value={{
        selectedWeek,
        setSelectedWeek,
        activeDay,
        started,
        finished,
        saved,
        exerciseTests,
        saveTestSet,
        saveRpe,
        hasExerciseRpe,
        isExerciseDone,
        lastExerciseId,
        restUntil,
        completedWorkouts,
        isWorkoutDone,
        start,
        finish,
        finishTestWorkout,
        saveSet,
        clearRest,
        complete,
      }}
    >
      {children}
    </WorkoutContext.Provider>
  );
}

export function useWorkout() {
  const context = useContext(WorkoutContext);

  if (!context) {
    throw new Error(
      'useWorkout must be inside WorkoutProvider'
    );
  }

  return context;
}
