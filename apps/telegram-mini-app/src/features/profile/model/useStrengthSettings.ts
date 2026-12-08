import { useEffect, useState } from 'react';

import {
  getActiveTrainingCycle,
  getStrengthStarts,
  updateStrengthStarts,
} from '../../../shared/api/trainingApi';

import type {
  UUID,
  StrengthStartResponse,
  StrengthStartRequest,
} from '../../../shared/api/trainingApiTypes';

type StrengthValue = {
  weight: string;
  reps: string;
};

function parseWeight(value: string) {
  return Number(value.trim().replace(',', '.'));
}

export function useStrengthSettings() {
  const [cycleId, setCycleId] = useState<UUID | null>(null);

  const [exercises, setExercises] =
    useState<StrengthStartResponse[]>([]);

  const [values, setValues] =
    useState<Record<number, StrengthValue>>({});

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [error, setError] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  const [noActiveCycle, setNoActiveCycle] = useState(false);
  const [requestId, setRequestId] = useState(0);

  useEffect(() => {
    let cancelled = false;

    async function loadSettings() {
      setLoading(true);
      setError(null);
      setSaveError(null);
      setNoActiveCycle(false);
      setCycleId(null);
      setExercises([]);
      setValues({});

      try {
        const cycle = await getActiveTrainingCycle();

        if (cancelled) return;

        if (!cycle) {
          setNoActiveCycle(true);
          return;
        }

        const data = await getStrengthStarts(cycle.id);

        if (cancelled) return;

        const sortedExercises = [...data].sort(
          (a, b) => a.exerciseId - b.exerciseId,
        );

        setCycleId(cycle.id);
        setExercises(sortedExercises);

        setValues(
          Object.fromEntries(
            sortedExercises.map(exercise => [
              exercise.exerciseId,
              {
                weight:
                  exercise.weight == null
                    ? ''
                    : String(exercise.weight),

                reps: String(exercise.repetitions),
              },
            ]),
          ),
        );
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : 'Не удалось загрузить силовые показатели.',
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void loadSettings();

    return () => {
      cancelled = true;
    };
  }, [requestId]);

  function updateValue(
    exerciseId: number,
    field: keyof StrengthValue,
    value: string,
  ) {
    setValues(previous => ({
      ...previous,
      [exerciseId]: {
        ...previous[exerciseId],
        [field]: value,
      },
    }));

    setSaveError(null);
  }

  function isWeightValid(exercise: StrengthStartResponse) {
    const value = values[exercise.exerciseId];

    if (!value) return false;

    const raw = value.weight.trim().replace(',', '.');

    // Для подтягиваний допустим собственный вес.
    if (exercise.exerciseId === 2 && raw === '') {
      return true;
    }

    return (
      /^\d+(?:\.\d{1,2})?$/.test(raw) &&
      Number.isFinite(parseWeight(raw)) &&
      parseWeight(raw) >= 0
    );
  }

  function isRepsValid(exercise: StrengthStartResponse) {
    const value = values[exercise.exerciseId];

    if (!value) return false;

    const repetitions = Number(value.reps);

    return (
      /^\d+$/.test(value.reps.trim()) &&
      Number.isInteger(repetitions) &&
      repetitions >= 1 &&
      repetitions <= 10
    );
  }

  const allValid =
    exercises.length === 11 &&
    exercises.every(
      exercise =>
        isWeightValid(exercise) &&
        isRepsValid(exercise),
    );

  function buildRequest(
    exercise: StrengthStartResponse,
  ): StrengthStartRequest {
    const value = values[exercise.exerciseId];

    return {
      exerciseId: exercise.exerciseId,

      weight:
        exercise.exerciseId === 2 &&
        value.weight.trim() === ''
          ? null
          : parseWeight(value.weight),

      repetitions: Number(value.reps),
    };
  }

  const changedExercises = allValid
    ? exercises
        .map(buildRequest)
        .filter((item, index) => {
          const original = exercises[index];

          return (
            item.weight !== original.weight ||
            item.repetitions !== original.repetitions
          );
        })
    : [];

  const hasChanges = changedExercises.length > 0;

  async function save(): Promise<boolean> {
    if (
      loading ||
      saving ||
      !cycleId ||
      !allValid ||
      !hasChanges
    ) {
      return false;
    }

    setSaving(true);
    setSaveError(null);

    try {
      await updateStrengthStarts(cycleId, {
        strengthStartRequests: changedExercises,
      });

      setExercises(previous =>
        previous.map(exercise => {
          const updated = changedExercises.find(
            item => item.exerciseId === exercise.exerciseId,
          );

          return updated
            ? { ...exercise, ...updated }
            : exercise;
        }),
      );

      return true;
    } catch (err) {
      setSaveError(
        err instanceof Error
          ? err.message
          : 'Не удалось сохранить силовые показатели.',
      );

      return false;
    } finally {
      setSaving(false);
    }
  }

  function reload() {
    setRequestId(previous => previous + 1);
  }

  return {
    exercises,
    values,
    loading,
    saving,
    error,
    saveError,
    noActiveCycle,
    allValid,
    hasChanges,
    updateValue,
    isWeightValid,
    isRepsValid,
    save,
    reload,
  };
}