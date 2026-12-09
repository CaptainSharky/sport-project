import { useRef, useState } from 'react';
import { Box, Dialog, DialogContent, Typography } from '@mui/material';
import { useNavigate } from 'react-router-dom';

import { WorkoutShell } from '../../../shared/ui/WorkoutShell';
import { PrimaryButton } from '../../../shared/ui/PrimaryButton';
import { AppIcon } from '../../../shared/ui/AppIcon';
import { WorkoutStatusDialog } from '../../../shared/ui/WorkoutStatusDialog';
import { completeWorkout } from '../../../shared/api/trainingApi';

import { useWorkoutDetails } from '../model/useWorkoutDetails';

export function WorkoutActivePage() {
  const navigate = useNavigate();

  const {
    workoutId,
    workout,
    loading,
    error,
    reload,
  } = useWorkoutDetails();

  const [dialogStatus, setDialogStatus] = useState<
    'confirm' | 'loading' | 'error' | 'success' | null
  >(null);
  const [showIncompleteWarning, setShowIncompleteWarning] = useState(false);
  const [finishError, setFinishError] = useState('');
  const finishingRef = useRef(false);

  if (loading) {
    return (
      <WorkoutShell>
        <Typography sx={{ color: 'text.secondary' }}>
          Загрузка тренировки...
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

  if (workout.status === 'PLANNED') {
    return (
      <WorkoutShell>
        <Typography sx={{ mb: 2 }}>
          Сначала начни эту тренировку из плана.
        </Typography>

        <PrimaryButton
          onClick={() =>
            navigate(
              `/workout/${workout.dayNumber}/plan${query}`,
            )
          }
        >
          К плану
        </PrimaryButton>
      </WorkoutShell>
    );
  }

  const exercises = [...workout.exercises].sort(
    (a, b) => a.position - b.position,
  );

  const incompleteExercises = exercises.filter(
    exercise => exercise.status !== 'COMPLETED',
  );

  const canFinish =
    workout.status === 'IN_PROGRESS' &&
    exercises.length > 0 &&
    incompleteExercises.length === 0;

  function openFinishDialog() {
    if (finishingRef.current || dialogStatus !== null) return;

    if (!canFinish) {
      setShowIncompleteWarning(true);
      return;
    }

    setFinishError('');
    setDialogStatus('confirm');
  }

  async function handleFinish() {
    if (!workoutId || !canFinish || finishingRef.current) return;

    finishingRef.current = true;
    setFinishError('');
    setDialogStatus('loading');

    try {
      const result = await completeWorkout(workoutId);

      if (result.status !== 'COMPLETED') {
        throw new Error('Сервер не подтвердил завершение тренировки.');
      }

      if (result.cycleCompleted) {
        navigate(
          `/program/completed?cycleId=${encodeURIComponent(result.cycleId)}`,
          { replace: true },
        );
        return;
      }

      setDialogStatus('success');
    } catch (err) {
      setFinishError(
        err instanceof Error
          ? err.message
          : 'Не удалось завершить тренировку.',
      );
      setDialogStatus('error');
    } finally {
      finishingRef.current = false;
    }
  }

  function goHome() {
    navigate('/home', { replace: true });
  }

  function closeFinishDialog() {
    if (finishingRef.current) return;

    if (dialogStatus === 'success') {
      goHome();
      return;
    }

    setDialogStatus(null);
  }

  return (
    <WorkoutShell>
      <Box
        sx={{
          display: 'flex',
          justifyContent: 'space-between',
          gap: 1,
          mb: 1.5,
        }}
      >
        <Typography
          sx={{
            color: 'primary.main',
            fontSize: 11,
            mb: 1.5,
          }}
        >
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
        Тренировка {workout.dayNumber}
      </Typography>

      <Typography
        sx={{
          color: 'text.secondary',
          fontSize: 13,
          lineHeight: 1.4,
          mb: 2,
        }}
      >
        Открывай упражнения, выполняй тестовую часть,
        если она предусмотрена, а затем рабочие подходы.
      </Typography>

      <Box sx={{ display: 'grid', gap: 1.25 }}>
        {exercises.map((exercise, index) => {
          const testSets = exercise.sets.filter(
            set => set.blockNumber === 1,
          );

          const workingSets = exercise.sets.filter(
            set => set.blockNumber !== 1,
          );

          const completedTestSets = testSets.filter(
            set => set.status === 'COMPLETED',
          ).length;

          const completedWorkingSets = workingSets.filter(
            set => set.status === 'COMPLETED',
          ).length;

          const exerciseDone =
            exercise.status === 'COMPLETED';

          const rpeSaved =
            exercise.checkpointRpe != null;

          const needsTest =
            completedTestSets < testSets.length;

          const needsRpe =
            testSets.length > 0 &&
            !needsTest &&
            !rpeSaved;

          const basePath =
            `/workout/${workout.dayNumber}/exercise/${exercise.id}`;

          let statusText = '';

          if (exerciseDone) {
            statusText = 'Упражнение завершено';
          } else if (needsTest) {
            statusText =
              `Тестовые подходы · ${completedTestSets}/${testSets.length}`;
          } else if (needsRpe) {
            statusText = 'Нужно ввести RPE';
          } else {
            statusText =
              `Рабочие подходы · ${completedWorkingSets}/${workingSets.length}`;

            if (rpeSaved) {
              statusText = `RPE сохранён · ${statusText}`;
            }
          }

          function openExercise() {
            if (needsTest) {
              navigate(`${basePath}/test${query}`);
            } else if (needsRpe) {
              navigate(`${basePath}/rpe${query}`);
            } else {
              navigate(`${basePath}${query}`);
            }
          }

          return (
            <Box
              key={exercise.id}
              component="button"
              type="button"
              disabled={
                workout.status !== 'IN_PROGRESS' ||
                dialogStatus !== null ||
                exerciseDone
              }
              onClick={openExercise}
              sx={{
                cursor: 'pointer',
                '&:disabled': {
                  cursor: 'default',
                },
                display: 'flex',
                alignItems: 'center',
                gap: 1.25,
                bgcolor: 'background.paper',
                border: 0,
                color: 'text.primary',
                textAlign: 'left',
                borderRadius: '16px',
                px: 1.5,
                py: 0.75,
                minHeight: 54,
                width: '100%',
              }}
            >
              <Box
                sx={{
                  width: 32,
                  height: 32,
                  border: '1px solid',
                  borderColor: exerciseDone
                    ? 'primary.main'
                    : '#788789',
                  borderRadius: '50%',
                  display: 'grid',
                  placeItems: 'center',
                  flexShrink: 0,
                  fontSize: 13,
                }}
              >
                {exerciseDone ? (
                  <AppIcon name="check" size={18} />
                ) : (
                  index + 1
                )}
              </Box>

              <Box sx={{ flex: 1, minWidth: 0 }}>
                <Typography
                  sx={{
                    fontSize: 13,
                    fontWeight: 500,
                  }}
                >
                  {exercise.exerciseName}
                </Typography>

                <Typography
                  sx={{
                    color: 'primary.main',
                    fontSize: 11,
                    mt: 0.25,
                  }}
                >
                  {statusText}
                </Typography>
              </Box>

              <Box
                sx={{
                  bgcolor: '#314D36',
                  borderRadius: '12px',
                  width: 44,
                  height: 44,
                  display: 'grid',
                  placeItems: 'center',
                  flexShrink: 0,
                }}
              >
                <AppIcon
                  name={exerciseDone ? 'check' : 'trending-up'}
                  size={24}
                />
              </Box>
            </Box>
          );
        })}
      </Box>

      <Box sx={{ mt: 2, display: 'grid', gap: 1 }}>
        {workout.status === 'IN_PROGRESS' && (
          <PrimaryButton
            disabled={dialogStatus !== null}
            onClick={openFinishDialog}
          >
            Завершить тренировку
          </PrimaryButton>
        )}

        {workout.status === 'COMPLETED' && (
          <Typography sx={{ color: 'primary.main', fontSize: 13 }}>
            Тренировка завершена!
          </Typography>
        )}
      </Box>

      <WorkoutStatusDialog
        status={dialogStatus}
        onClose={closeFinishDialog}
        onConfirm={handleFinish}
        onRetry={handleFinish}
        onSuccess={goHome}
        week={workout.weekNumber}
        day={workout.dayNumber}
        errorTitle="Не удалось завершить тренировку"
        errorMessage={finishError || undefined}
      />

      <Dialog
        open={showIncompleteWarning}
        onClose={() => setShowIncompleteWarning(false)}
        maxWidth="xs"
        fullWidth
        slotProps={{
          paper: {
            sx: {
              bgcolor: '#101617',
              color: '#F5F6F7',
              borderRadius: '20px',
              m: 2,
              width: 'calc(100% - 32px)',
              maxWidth: 390,
            },
          },
        }}
      >
        <DialogContent sx={{ p: 2.5 }}>
          <Typography sx={{ fontSize: 20, fontWeight: 700, mb: 1.5 }}>
            Тренировка ещё не завершена
          </Typography>

          <Typography sx={{ fontSize: 14, color: '#AAB7B9', mb: 2 }}>
            Выполни все запланированные подходы и введи RPE там,
            где предусмотрен тестовый блок.
          </Typography>

          {incompleteExercises.map(exercise => {
            const completed = exercise.sets.filter(
              set => set.status === 'COMPLETED',
            ).length;

            const needsRpe =
              exercise.sets.some(set => set.blockNumber === 1) &&
              exercise.checkpointRpe == null;

            return (
              <Box
                key={exercise.id}
                sx={{ bgcolor: '#27302F', borderRadius: '12px', p: 1.5, mb: 1 }}
              >
                <Typography sx={{ fontSize: 14, fontWeight: 600 }}>
                  {exercise.exerciseName}
                </Typography>
                <Typography sx={{ fontSize: 12, color: 'primary.main', mt: 0.5 }}>
                  Выполнено {completed} из {exercise.sets.length}
                  {needsRpe ? ' · RPE не сохранён' : ''}
                </Typography>
              </Box>
            );
          })}

          <PrimaryButton onClick={() => setShowIncompleteWarning(false)}>
            Продолжить тренировку
          </PrimaryButton>
        </DialogContent>
      </Dialog>
    </WorkoutShell>
  );
}
