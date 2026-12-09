import { useEffect, useRef, useState } from 'react';

import {
  getExercises,
  getRoundingSettings,
  updateRoundingSetting,
} from '../../../shared/api/trainingApi';

const MIN_STEP = 0.01;
const MAX_STEP = 9999.99;
const STEP_CHANGE = 0.5;

// Подтягивания не отображаются согласно макету
const PULL_UPS_ID = 2;

type RoundingExercise = {
  exerciseId: number;
  exerciseName: string;
  roundingStep: number;
};

export function useRoundingSettings() {
  const [exercises, setExercises] =
    useState<RoundingExercise[]>([]);

  const [values, setValues] =
    useState<Record<number, number>>({});

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [error, setError] =
    useState<string | null>(null);

  const [saveError, setSaveError] =
    useState<string | null>(null);

  const [requestId, setRequestId] = useState(0);

  const savingRef = useRef(false);

  useEffect(() => {
    let cancelled = false;

    async function loadSettings() {
      setLoading(true);
      setError(null);
      setSaveError(null);
      setExercises([]);
      setValues({});

      try {
        const [exerciseList, settings] =
          await Promise.all([
            getExercises(),
            getRoundingSettings(),
          ]);

        if (cancelled) return;

        const settingsById = new Map(
          settings.map(setting => [
            setting.exerciseId,
            setting.roundingStep,
          ]),
        );

        const data = exerciseList
          .filter(
            exercise => exercise.id !== PULL_UPS_ID,
          )
          .sort((a, b) => a.id - b.id)
          .map(exercise => {
            const roundingStep =
              settingsById.get(exercise.id);

            if (
              roundingStep == null ||
              !Number.isFinite(roundingStep) ||
              roundingStep < MIN_STEP ||
              roundingStep > MAX_STEP
            ) {
              throw new Error(
                `Некорректная настройка для упражнения: ${exercise.name}`,
              );
            }

            return {
              exerciseId: exercise.id,
              exerciseName: exercise.name,
              roundingStep,
            };
          });

        setExercises(data);

        setValues(
          Object.fromEntries(
            data.map(exercise => [
              exercise.exerciseId,
              exercise.roundingStep,
            ]),
          ),
        );
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : 'Не удалось загрузить настройки.',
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

  function changeStep(
    exerciseId: number,
    direction: -1 | 1,
  ) {
    if (savingRef.current) return;

    setValues(previous => {
      const current = previous[exerciseId];

      if (current == null) {
        return previous;
      }

      const next = Number(
        (current + direction * STEP_CHANGE).toFixed(2),
      );

      return {
        ...previous,
        [exerciseId]: Math.min(
          MAX_STEP,
          Math.max(MIN_STEP, next),
        ),
      };
    });

    setSaveError(null);
  }

  const changedExercises = exercises.filter(
    exercise =>
      values[exercise.exerciseId] !==
      exercise.roundingStep,
  );

  const hasChanges = changedExercises.length > 0;

  async function save(): Promise<boolean> {
    if (
      loading ||
      savingRef.current ||
      !hasChanges
    ) {
      return false;
    }

    savingRef.current = true;
    setSaving(true);
    setSaveError(null);

    let savedCount = 0;

    try {
      // Сохраняем только изменённые настройки.
      // Запросы выполняются последовательно.
      for (const exercise of changedExercises) {
        const roundingStep =
          values[exercise.exerciseId];

        if (
          !Number.isFinite(roundingStep) ||
          roundingStep < MIN_STEP ||
          roundingStep > MAX_STEP
        ) {
          throw new Error(
            'Указан некорректный шаг округления.',
          );
        }

        await updateRoundingSetting(
          exercise.exerciseId,
          { roundingStep },
        );

        savedCount += 1;

        // Запоминаем успешно сохранённую настройку.
        setExercises(previous =>
          previous.map(item =>
            item.exerciseId === exercise.exerciseId
              ? { ...item, roundingStep }
              : item,
          ),
        );
      }

      return true;
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : 'Не удалось сохранить настройки.';

      setSaveError(
        savedCount > 0
          ? `Сохранено настроек: ${savedCount} из ${changedExercises.length}. ${message} Повтори сохранение оставшихся настроек.`
          : message,
      );

      return false;
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  }

  function reload() {
    if (savingRef.current) return;

    setRequestId(previous => previous + 1);
  }

  return {
    exercises,
    values,
    loading,
    saving,
    error,
    saveError,
    hasChanges,
    minStep: MIN_STEP,
    maxStep: MAX_STEP,
    changeStep,
    save,
    reload,
  };
}