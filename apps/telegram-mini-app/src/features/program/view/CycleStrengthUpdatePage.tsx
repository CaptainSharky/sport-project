import { useEffect, useRef, useState } from 'react';
import { Box, TextField, Typography } from '@mui/material';
import {
  useNavigate,
  useSearchParams,
} from 'react-router-dom';

import { WorkoutShell } from '../../../shared/ui/WorkoutShell';
import { PrimaryButton } from '../../../shared/ui/PrimaryButton';
import { AppIcon } from '../../../shared/ui/AppIcon';

import {
  createTrainingCycle,
  getActiveTrainingCycle,
} from '../../../shared/api/trainingApi';

import type {
  TrainingCycleExerciseResult,
} from '../../../shared/api/trainingApiTypes';

import { useWorkout } from '../../workout/model/WorkoutContext';
import { useCycleResults } from '../model/useCycleResults';

type StrengthRow = TrainingCycleExerciseResult & {
  weight: string;
  repetitions: string;
};

function isWeightValid(row: StrengthRow) {
  const value = row.weight.trim().replace(',', '.');

  if (value === '') {
    return row.recommendedWeight === null;
  }

  return /^\d+(?:\.\d{1,2})?$/.test(value) &&
    Number.isFinite(Number(value)) &&
    Number(value) >= 0;
}

function isRepetitionsValid(row: StrengthRow) {
  return /^\d+$/.test(row.repetitions) &&
    Number(row.repetitions) >= 1 &&
    Number(row.repetitions) <= 10;
}

function formatWeight(weight: number | null) {
  return weight === null
    ? 'Свой вес'
    : `${weight.toLocaleString('ru-RU')} кг`;
}

export function CycleStrengthUpdatePage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const { setSelectedWeek } = useWorkout();

  const cycleId = searchParams.get('cycleId');

  const {
    results,
    loading,
    error,
    reload,
  } = useCycleResults(cycleId);

  const [rows, setRows] = useState<StrengthRow[]>([]);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');

  const savingRef = useRef(false);

  useEffect(() => {
    if (!results) {
      setRows([]);
      return;
    }

    setRows(
      results.exercises.map(exercise => ({
        ...exercise,
        weight:
          exercise.recommendedWeight === null
            ? ''
            : String(exercise.recommendedWeight),
        repetitions: String(exercise.recommendedReps),
      })),
    );
  }, [results]);

  function updateRow(
    exerciseId: number,
    field: 'weight' | 'repetitions',
    value: string,
  ) {
    setSaveError('');

    setRows(previous =>
      previous.map(row =>
        row.exerciseId === exerciseId
          ? { ...row, [field]: value }
          : row,
      ),
    );
  }

  const canSave =
    !loading &&
    !error &&
    rows.length === 11 &&
    new Set(rows.map(row => row.exerciseId)).size === 11 &&
    rows.every(
      row =>
        isWeightValid(row) &&
        isRepetitionsValid(row),
    );

  async function handleSave() {
    if (!canSave || savingRef.current) return;

    savingRef.current = true;
    setSaving(true);
    setSaveError('');

    try {
      const activeCycle = await getActiveTrainingCycle();

      if (activeCycle) {
        navigate('/home', { replace: true });
        return;
      }

      const result = await createTrainingCycle({
        strengthStartRequests: rows.map(row => ({
          exerciseId: row.exerciseId,
          weight:
            row.weight.trim() === ''
              ? null
              : Number(row.weight.replace(',', '.')),
          repetitions: Number(row.repetitions),
        })),
      });

      if (result.status !== 'ACTIVE') {
        throw new Error(
          'Сервер не подтвердил создание нового цикла.',
        );
      }

      setSelectedWeek(1);

      navigate(
        `/program/new-cycle?cycleId=${encodeURIComponent(result.id)}`,
        { replace: true },
      );
    } catch (err) {
      setSaveError(
        err instanceof Error
          ? err.message
          : 'Не удалось создать тренировочный цикл.',
      );
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <WorkoutShell>
        <Typography sx={{ color: 'text.secondary' }}>
          Загружаем рекомендации программы...
        </Typography>
      </WorkoutShell>
    );
  }

  if (error || !results) {
    return (
      <WorkoutShell>
        <Typography sx={{ color: 'error.main', mb: 2 }}>
          {error ?? 'Результаты программы не найдены.'}
        </Typography>

        <PrimaryButton onClick={reload}>
          Повторить
        </PrimaryButton>
      </WorkoutShell>
    );
  }

  return (
    <WorkoutShell>
      <Typography
        sx={{
          fontSize: 11,
          color: 'primary.main',
          mb: 1.5,
        }}
      >
        ОБНОВЛЕНИЕ СИЛОВЫХ
      </Typography>

      <Typography
        component="h1"
        sx={{
          fontSize: 22,
          fontWeight: 700,
          mb: 1.5,
        }}
      >
        Твои новые силовые
      </Typography>

      <Typography
        sx={{
          fontSize: 15,
          color: 'text.secondary',
          lineHeight: 1.4,
          mb: 2,
        }}
      >
        Проверь предложенные стартовые результаты.
        Любое значение можно исправить перед
        запуском новой программы.
      </Typography>

      {/* Рекомендации программы */}
      <Box
        sx={{
          bgcolor: '#273E30',
          borderRadius: '18px',
          p: 2,
          mb: 2,
        }}
      >
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            gap: 1,
            mb: 1,
          }}
        >
          <AppIcon name="circle-check" size={22} />

          <Typography
            sx={{
              fontSize: 15,
              fontWeight: 600,
            }}
          >
            Рекомендации программы
          </Typography>
        </Box>

        <Typography
          sx={{
            fontSize: 14,
            color: 'text.secondary',
            lineHeight: 1.4,
          }}
        >
          Программа предложила новые стартовые значения
          на основе твоих последних результатов.
          При необходимости ты можешь изменить их
          вручную перед запуском нового цикла.
        </Typography>
      </Box>

      {/* Список упражнений */}
      <Box sx={{ display: 'grid', gap: 1.5 }}>
        {rows.map(row => (
          <Box
            key={row.exerciseId}
            sx={{
              bgcolor: 'background.paper',
              borderRadius: '18px',
              p: 1.75,
            }}
          >
            <Typography
              sx={{
                fontSize: 15,
                fontWeight: 600,
                mb: 1.5,
              }}
            >
              {row.exerciseName}
            </Typography>

            {/* Сравнение показателей */}
            <Box
              sx={{
                display: 'grid',
                gridTemplateColumns: '1fr auto 1fr',
                alignItems: 'center',
                gap: 1,
                mb: 1.5,
              }}
            >
              <Box>
                <Typography
                  sx={{
                    fontSize: 12,
                    color: 'text.secondary',
                    mb: 0.5,
                  }}
                >
                  Предыдущий старт
                </Typography>

                <Typography sx={{ fontSize: 14 }}>
                  {formatWeight(row.previousWeight)}
                  {' × '}
                  {row.previousReps}
                </Typography>
              </Box>

              <AppIcon name="arrow-right" size={16} />

              <Box sx={{ textAlign: 'right' }}>
                <Typography
                  sx={{
                    fontSize: 12,
                    color: 'text.secondary',
                    mb: 0.5,
                  }}
                >
                  Рекомендовано
                </Typography>

                <Typography
                  sx={{
                    fontSize: 15,
                    color: 'primary.main',
                    fontWeight: 600,
                  }}
                >
                  {formatWeight(row.recommendedWeight)}
                  {' × '}
                  {row.recommendedReps}
                </Typography>
              </Box>
            </Box>

            {/* Редактирование показателей */}
            <Box
              sx={{
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                gap: 1.5,
              }}
            >
              <Box sx={{ minWidth: 0 }}>
                <Typography
                  sx={{
                    fontSize: 12,
                    color: 'text.secondary',
                    mb: 0.5,
                  }}
                >
                  Новый вес, кг
                </Typography>

                <TextField
                  fullWidth
                  size="small"
                  value={row.weight}
                  disabled={saving}
                  error={!isWeightValid(row)}
                  placeholder={
                    row.recommendedWeight === null
                      ? 'Свой вес'
                      : '0'
                  }
                  onChange={event =>
                    updateRow(
                      row.exerciseId,
                      'weight',
                      event.target.value,
                    )
                  }
                  slotProps={{
                    htmlInput: {
                      inputMode: 'decimal',
                      'aria-label':
                        `Вес: ${row.exerciseName}`,
                    },
                  }}
                  sx={{
                    '& .MuiOutlinedInput-root': {
                      borderRadius: '24px',
                      fontSize: 14,
                    },
                  }}
                />
              </Box>

              <Box sx={{ minWidth: 0 }}>
                <Typography
                  sx={{
                    fontSize: 12,
                    color: 'text.secondary',
                    mb: 0.5,
                  }}
                >
                  Повторения
                </Typography>

                <TextField
                  fullWidth
                  size="small"
                  value={row.repetitions}
                  disabled={saving}
                  error={!isRepetitionsValid(row)}
                  onChange={event =>
                    updateRow(
                      row.exerciseId,
                      'repetitions',
                      event.target.value,
                    )
                  }
                  slotProps={{
                    htmlInput: {
                      inputMode: 'numeric',
                      'aria-label':
                        `Повторения: ${row.exerciseName}`,
                    },
                  }}
                  sx={{
                    '& .MuiOutlinedInput-root': {
                      borderRadius: '24px',
                      fontSize: 14,
                    },
                  }}
                />
              </Box>
            </Box>

            {!isWeightValid(row) && (
              <Typography
                sx={{
                  color: 'error.main',
                  fontSize: 12,
                  mt: 1,
                }}
              >
                Укажи неотрицательный вес с точностью
                до двух знаков после запятой.
              </Typography>
            )}

            {!isRepetitionsValid(row) && (
              <Typography
                sx={{
                  color: 'error.main',
                  fontSize: 12,
                  mt: 1,
                }}
              >
                Укажи целое число повторений от 1 до 10.
              </Typography>
            )}
          </Box>
        ))}
      </Box>

      {rows.length !== 11 && (
        <Typography sx={{ color: 'error.main', mt: 2 }}>
          Не удалось получить все 11 упражнений.
        </Typography>
      )}

      {saveError && (
        <Typography
          role="alert"
          sx={{
            color: 'error.main',
            fontSize: 14,
            mt: 2,
          }}
        >
          {saveError}
        </Typography>
      )}

      <Box sx={{ mt: 'auto', pt: 3 }}>
        <PrimaryButton
          disabled={!canSave || saving}
          onClick={handleSave}
          endIcon={
            <AppIcon name="arrow-right" size={16} dark />
          }
        >
          {saving ? 'Создаём программу...' : 'Продолжить'}
        </PrimaryButton>
      </Box>
    </WorkoutShell>
  );
}