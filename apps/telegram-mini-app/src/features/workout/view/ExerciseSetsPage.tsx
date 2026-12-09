import { useState } from 'react';
import { Box, Typography } from '@mui/material';
import { useNavigate, useParams } from 'react-router-dom';

import { AppIcon } from '../../../shared/ui/AppIcon';
import { PrimaryButton } from '../../../shared/ui/PrimaryButton';
import { WorkoutShell } from '../../../shared/ui/WorkoutShell';

import {
  completeWorkoutSet,
  getWorkoutDetails,
} from '../../../shared/api/trainingApi';

import { confirmedWrite } from '../../../shared/api/writeConfirmation';
import type { WorkoutSetResponse } from '../../../shared/api/trainingApiTypes';

import { useWorkoutDetails } from '../model/useWorkoutDetails';

type StepperProps = {
  title: string;
  value: number;
  setValue: (value: number) => void;
  step: number;
  min: number;
  max: number;
  disabled?: boolean;
};

function Stepper({
  title,
  value,
  setValue,
  step,
  min,
  max,
  disabled = false,
}: StepperProps) {
  function decrease() {
    setValue(
      Math.max(
        min,
        Number((value - step).toFixed(2)),
      ),
    );
  }

  function increase() {
    setValue(
      Math.min(
        max,
        Number((value + step).toFixed(2)),
      ),
    );
  }

  return (
    <Box
      sx={{
        minWidth: 0,
        flex: 1,
        bgcolor: '#1B302B',
        borderRadius: '12px',
        p: 1.5,
        textAlign: 'center',
      }}
    >
      <Typography
        sx={{
          fontSize: 12,
          color: 'text.secondary',
          mb: 0.5,
        }}
      >
        {title}
      </Typography>

      <Typography
        sx={{
          fontWeight: 700,
          fontSize: 17,
          mb: 1,
        }}
      >
        {value}
      </Typography>

      <Box
        sx={{
          display: 'flex',
          justifyContent: 'space-between',
          gap: 1,
        }}
      >
        <Box
          component="button"
          type="button"
          aria-label={`Уменьшить ${title}`}
          disabled={disabled || value <= min}
          onClick={decrease}
          sx={{
            width: 35,
            height: 35,
            display: 'grid',
            placeItems: 'center',
            bgcolor: '#354B49',
            border: 0,
            borderRadius: '8px',
            cursor: 'pointer',
            '&:disabled': {
              opacity: 0.4,
              cursor: 'not-allowed',
            },
          }}
        >
          <AppIcon name="minus" size={17} />
        </Box>

        <Box
          component="button"
          type="button"
          aria-label={`Увеличить ${title}`}
          disabled={disabled || value >= max}
          onClick={increase}
          sx={{
            width: 35,
            height: 35,
            display: 'grid',
            placeItems: 'center',
            bgcolor: '#354B49',
            border: 0,
            borderRadius: '8px',
            cursor: 'pointer',
            '&:disabled': {
              opacity: 0.4,
              cursor: 'not-allowed',
            },
          }}
        >
          <AppIcon name="plus" size={17} />
        </Box>
      </Box>
    </Box>
  );
}

function formatRecommendation(set: WorkoutSetResponse) {
  const weight =
    set.plannedWeight != null
      ? `${set.plannedWeight} кг`
      : set.plannedWeightText;

  const reps =
    set.plannedReps != null
      ? `${set.plannedReps} повторений`
      : set.plannedRepsText;

  return (
    [weight, reps].filter(Boolean).join(' × ') ||
    'Рекомендация не указана'
  );
}

function formatActual(set: WorkoutSetResponse) {
  return set.actualWeight == null
    ? `${set.actualReps ?? '—'} повторений`
    : `${set.actualWeight} кг × ${set.actualReps ?? '—'}`;
}

function WorkingSetForm({
  set,
  workoutId,
  onSaved,
}: {
  set: WorkoutSetResponse;
  workoutId: string;
  onSaved: () => void;
}) {
  const [weight, setWeight] = useState(
    set.plannedWeight ?? 0,
  );

  const [reps, setReps] = useState(
    set.plannedReps ?? 1,
  );

  const [withWeight, setWithWeight] = useState(
    set.plannedWeight != null,
  );

  const [repsConfirmed, setRepsConfirmed] = useState(
    set.plannedReps != null,
  );

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  async function handleSave() {
    if (saving) return;

    if (
      !Number.isInteger(reps) ||
      reps < 1 ||
      !repsConfirmed ||
      (withWeight &&
        (!Number.isFinite(weight) || weight < 0))
    ) {
      setError(
        'Укажи корректный фактический результат.',
      );
      return;
    }

    setSaving(true);
    setError('');

    try {
      const result = {
  actualWeight: withWeight ? weight : null,
  actualReps: reps,
};

await confirmedWrite(
  () => getWorkoutDetails(workoutId),
  () => completeWorkoutSet(set.id, result),
  data =>
    data.exercises.some(exercise =>
      exercise.sets.some(item =>
        item.id === set.id &&
        item.status === 'COMPLETED' &&
        item.actualWeight === result.actualWeight &&
        item.actualReps === result.actualReps,
      ),
    ),
);

onSaved();

      onSaved();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Не удалось сохранить подход.',
      );

      setSaving(false);
    }
  }

  return (
    <Box
      sx={{
        p: 1.5,
        borderTop: '1px solid #405746',
      }}
    >
      <Typography
        sx={{
          fontSize: 12,
          color: 'text.secondary',
          textAlign: 'center',
          mb: 0.5,
        }}
      >
        Рекомендованный результат
      </Typography>

      <Typography
        sx={{
          fontSize: 25,
          fontWeight: 700,
          textAlign: 'center',
          mb: 2,
        }}
      >
        {formatRecommendation(set)}
      </Typography>

      <Typography
        sx={{
          fontSize: 15,
          fontWeight: 600,
          mb: 1.5,
        }}
      >
        Фактический результат
      </Typography>

      {set.plannedWeight == null && (
        <Box
          component="button"
          type="button"
          disabled={saving}
          onClick={() => setWithWeight(value => !value)}
          sx={{
            bgcolor: 'transparent',
            color: 'primary.main',
            border: 0,
            p: 0,
            mb: 1.5,
            fontSize: 12,
            cursor: 'pointer',
          }}
        >
          {withWeight
            ? 'Выполнено без дополнительного веса'
            : 'Указать фактический вес'}
        </Box>
      )}

      <Box
        sx={{
          display: 'flex',
          gap: 1,
          mb: 1.5,
        }}
      >
        {withWeight && (
          <Stepper
            title="Вес, кг"
            value={weight}
            setValue={setWeight}
            step={2.5}
            min={0}
            max={Math.max(500, set.plannedWeight ?? 0)}
            disabled={saving}
          />
        )}

        <Stepper
          title="Повторения"
          value={reps}
          setValue={value => {
            setReps(value);
            setRepsConfirmed(true);
          }}
          step={1}
          min={1}
          max={Math.max(100, set.plannedReps ?? 0)}
          disabled={saving}
        />
      </Box>

      {!repsConfirmed && (
        <Box
          component="button"
          type="button"
          disabled={saving}
          onClick={() => setRepsConfirmed(true)}
          sx={{
            bgcolor: 'transparent',
            border: 0,
            color: 'primary.main',
            fontSize: 12,
            mb: 1.5,
            cursor: 'pointer',
          }}
        >
          Подтвердить количество повторений: {reps}
        </Box>
      )}

      {error && (
        <Typography
          role="alert"
          sx={{
            color: 'error.main',
            fontSize: 12,
            mb: 1.5,
          }}
        >
          {error}
        </Typography>
      )}

      <PrimaryButton
        disabled={saving || !repsConfirmed}
        onClick={handleSave}
        endIcon={
          <AppIcon name="check" size={17} dark />
        }
      >
        {saving
          ? 'Сохранение...'
          : 'Сохранить подход'}
      </PrimaryButton>
    </Box>
  );
}

export function ExerciseSetsPage() {
  const navigate = useNavigate();
  const { id } = useParams();

  const {
    workoutId,
    workout,
    loading,
    error,
    reload,
  } = useWorkoutDetails();

  const [openedSetId, setOpenedSetId] =
    useState<string | null>(null);

  if (loading) {
    return (
      <WorkoutShell>
        <Typography sx={{ color: 'text.secondary' }}>
          Загрузка рабочих подходов...
        </Typography>
      </WorkoutShell>
    );
  }

  if (error || !workout || !workoutId) {
    return (
      <WorkoutShell>
        <Typography sx={{ color: 'error.main', mb: 2 }}>
          {error ?? 'Тренировка не найдена.'}
        </Typography>

        <PrimaryButton
          onClick={() => {
            if (workoutId) {
              reload();
            } else {
              navigate('/program');
            }
          }}
        >
          {workoutId ? 'Повторить' : 'К программе'}
        </PrimaryButton>
      </WorkoutShell>
    );
  }

  const query =
    `?workoutId=${encodeURIComponent(workoutId)}`;

  const activePath =
    `/workout/${workout.dayNumber}/active${query}`;

  const exercise = workout.exercises.find(
    item => item.id === id,
  );

  if (!exercise) {
    return (
      <WorkoutShell>
        <Typography sx={{ mb: 2 }}>
          Упражнение не найдено.
        </Typography>

        <PrimaryButton
          onClick={() => navigate(activePath)}
        >
          Вернуться к тренировке
        </PrimaryButton>
      </WorkoutShell>
    );
  }

  const basePath =
    `/workout/${workout.dayNumber}/exercise/${exercise.id}`;

  const testSets = exercise.sets.filter(
    set => set.blockNumber === 1,
  );

  const workingSets = exercise.sets
    .filter(set => set.blockNumber !== 1)
    .sort(
      (a, b) =>
        a.blockNumber - b.blockNumber ||
        a.setNumber - b.setNumber,
    );

  const hasTestBlock = testSets.length > 0;

  const testsCompleted = testSets.every(
    set => set.status === 'COMPLETED',
  );

  const rpeSaved = exercise.checkpointRpe != null;

  const canWork =
    !hasTestBlock ||
    (testsCompleted && rpeSaved);

  const completedCount = workingSets.filter(
    set => set.status === 'COMPLETED',
  ).length;

  const currentSet = workingSets.find(
    set => set.status !== 'COMPLETED',
  );

  const allCompleted =
    workingSets.length > 0 &&
    completedCount === workingSets.length;

  const canEdit =
    workout.status === 'IN_PROGRESS' &&
    exercise.status !== 'COMPLETED' &&
    canWork;

  return (
    <WorkoutShell>
      <Box
        component="button"
        type="button"
        onClick={() => navigate(activePath)}
        sx={{
          display: 'flex',
          alignItems: 'center',
          gap: 1,
          bgcolor: 'transparent',
          border: 0,
          color: 'text.secondary',
          p: 0,
          cursor: 'pointer',
          alignSelf: 'start',
          mb: 1.5,
        }}
      >
        <AppIcon name="arrow-left" size={18} />

        <Typography sx={{ fontSize: 12 }}>
          НЕДЕЛЯ {workout.weekNumber} · ДЕНЬ {workout.dayNumber}
        </Typography>
      </Box>

      <Typography
        component="h1"
        sx={{
          fontSize: 20,
          fontWeight: 700,
          mb: 1.5,
        }}
      >
        {exercise.exerciseName}
      </Typography>

      <Box
        sx={{
          bgcolor: '#23392E',
          borderRadius: '12px',
          p: 1.5,
          mb: 2,
        }}
      >
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            gap: 1,
            mb: 0.75,
          }}
        >
          <AppIcon
            name={canWork ? 'check' : 'lock'}
            size={18}
          />

          <Typography
            sx={{
              fontSize: 13,
              fontWeight: 600,
              color: 'primary.main',
            }}
          >
            {!hasTestBlock
              ? 'Тестовый блок не предусмотрен'
              : rpeSaved
                ? `RPE сохранён: ${exercise.checkpointRpe}`
                : 'Необходимо завершить тестовый блок'}
          </Typography>
        </Box>

        <Typography
          sx={{
            fontSize: 12,
            lineHeight: 1.4,
            color: 'text.secondary',
          }}
        >
          {canWork
            ? 'Выполняй рабочие подходы последовательно и сохраняй фактические результаты.'
            : 'Рабочие подходы станут доступны после выполнения тестовых подходов и сохранения RPE.'}
        </Typography>

        {!canWork && workout.status === 'IN_PROGRESS' && (
          <Box sx={{ mt: 1.5 }}>
            <PrimaryButton
              onClick={() =>
                navigate(
                  `${basePath}/${testsCompleted ? 'rpe' : 'test'}${query}`,
                )
              }
            >
              {testsCompleted
                ? 'Ввести RPE'
                : 'К тестовым подходам'}
            </PrimaryButton>
          </Box>
        )}
      </Box>

      <Box
        sx={{
          display: 'flex',
          justifyContent: 'space-between',
          mb: 1.5,
        }}
      >
        <Typography
          sx={{
            fontSize: 12,
            color: 'text.secondary',
          }}
        >
          РАБОЧИЕ ПОДХОДЫ
        </Typography>

        <Typography
          sx={{
            fontSize: 12,
            color: 'primary.main',
          }}
        >
          {completedCount} / {workingSets.length}
        </Typography>
      </Box>

      {workingSets.length === 0 && (
        <Typography sx={{ mb: 2, fontSize: 13 }}>
          В этом упражнении нет рабочих подходов.
        </Typography>
      )}

      {workingSets.map((set, index) => {
        const done = set.status === 'COMPLETED';

        const current =
          canEdit && currentSet?.id === set.id;

        const expanded =
          current && openedSetId === set.id;

        return (
          <Box
            key={set.id}
            sx={{
              bgcolor: 'background.paper',
              borderRadius: '18px',
              overflow: 'hidden',
              mb: 1.5,
              border: '1px solid',
              borderColor: current
                ? '#405746'
                : 'transparent',
            }}
          >
            <Box
              component="button"
              type="button"
              disabled={!current}
              onClick={() =>
                setOpenedSetId(
                  expanded ? null : set.id,
                )
              }
              sx={{
                display: 'flex',
                alignItems: 'center',
                gap: 1.5,
                width: '100%',
                minHeight: 64,
                p: 1.5,
                bgcolor: 'transparent',
                color: 'text.primary',
                border: 0,
                textAlign: 'left',
                cursor: current ? 'pointer' : 'default',
              }}
            >
              {done ? (
                <AppIcon
                  name="circle-check"
                  size={34}
                />
              ) : (
                <Box
                  sx={{
                    width: 32,
                    height: 32,
                    border: '1px solid',
                    borderColor: current
                      ? 'primary.main'
                      : '#718080',
                    borderRadius: '50%',
                    display: 'grid',
                    placeItems: 'center',
                    flexShrink: 0,
                  }}
                >
                  {index + 1}
                </Box>
              )}

              <Box sx={{ flex: 1 }}>
                <Typography
                  sx={{
                    fontSize: 14,
                    fontWeight: 500,
                  }}
                >
                  Подход {index + 1}
                </Typography>

                <Typography
                  sx={{
                    fontSize: 12,
                    color: current
                      ? 'primary.main'
                      : 'text.secondary',
                    mt: 0.5,
                  }}
                >
                  {done
                    ? formatActual(set)
                    : !canWork
                      ? 'Ожидает завершения тестового блока'
                      : formatRecommendation(set)}
                </Typography>
              </Box>

              <AppIcon
                name={
                  done
                    ? 'check'
                    : current
                      ? 'chevron-right'
                      : 'lock'
                }
                size={18}
              />
            </Box>

            {expanded && (
              <WorkingSetForm
                key={set.id}
                set={set}
                workoutId={workoutId}
                onSaved={() => {
                  setOpenedSetId(null);

                  const hasNextSet = workingSets.some(
                    item =>
                      item.id !== set.id &&
                      item.status !== 'COMPLETED',
                  );

                  if (hasNextSet) {
                    const restParams = new URLSearchParams({
                      workoutId,
                      exerciseId: exercise.id,
                      setId: set.id,
                      restUntil: String(Date.now() + 180_000),
                    });

                    navigate(
                      `/workout/${workout.dayNumber}/rest?${restParams.toString()}`,
                      { replace: true },
                    );
                  } else {
                    reload();
                  }
                }}
              />
            )}
          </Box>
        );
      })}

      <Box sx={{ mt: 1 }}>
        <PrimaryButton
          onClick={() => navigate(activePath)}
          endIcon={
            <AppIcon
              name="arrow-right"
              size={17}
              dark
            />
          }
        >
          {allCompleted
            ? 'Завершить упражнение'
            : 'Вернуться к тренировке'}
        </PrimaryButton>
      </Box>
    </WorkoutShell>
  );
}
