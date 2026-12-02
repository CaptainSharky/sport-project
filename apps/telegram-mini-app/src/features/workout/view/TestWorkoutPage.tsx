
import { useState } from 'react';
import {
  Navigate,
  useNavigate,
  useParams,
} from 'react-router-dom';

import {
  Box,
  TextField,
  Typography,
} from '@mui/material';

import { AppIcon } from '../../../shared/ui/AppIcon';
import { PrimaryButton } from '../../../shared/ui/PrimaryButton';
import { WorkoutShell } from '../../../shared/ui/WorkoutShell';

import { getWorkoutExercises } from '../model/workoutData';
import { useWorkout } from '../model/WorkoutContext';

export function TestWorkoutPage() {
  const navigate = useNavigate();

  const { day: dayParam, id: idParam } = useParams();

  const day = Number(dayParam);
  const exerciseId = Number(idParam);

const {
  selectedWeek,
  activeDay,
  exerciseTests,
  saveTestSet,
  saved,
  hasExerciseRpe,
} = useWorkout();

  const exercise = getWorkoutExercises(day).find(
    (item) => item.id === exerciseId
  );

  const savedTest = exerciseTests[exerciseId]?.testSet;

  const requiresWeight = exercise?.requiresWeight !== false;

  const [opened, setOpened] = useState(!savedTest);

  const [weight, setWeight] = useState(
    savedTest ? String(savedTest.weight) : ''
  );

  const [reps, setReps] = useState(
    savedTest ? String(savedTest.reps) : ''
  );

  const [error, setError] = useState('');

  const workingStarted =
    (saved[exerciseId]?.length ?? 0) > 0;

  const basePath = `/workout/${day}/exercise/${exerciseId}`;

  function handleSave() {
    const weightValue = requiresWeight
      ? Number(weight.replace(',', '.'))
      : 0;

    const repsValue = Number(reps);

    const weightValid =
      !requiresWeight ||
      (
        weight.trim() !== '' &&
        Number.isFinite(weightValue) &&
        weightValue > 0
      );

    const repsValid =
      reps.trim() !== '' &&
      Number.isInteger(repsValue) &&
      repsValue >= 1 &&
      repsValue <= 30;

    if (!weightValid || !repsValid) {
      setError(
        'Введи корректный вес и количество повторений.'
      );
      return;
    }

    saveTestSet(exerciseId, {
      weight: weightValue,
      reps: repsValue,
    });

    setOpened(false);
    setError('');
  }

  if (!exercise || activeDay !== day) {
  return (
    <WorkoutShell>
      <Typography sx={{ mb: 2 }}>
        Упражнение недоступно.
      </Typography>

      <PrimaryButton
        onClick={() => navigate('/program')}
      >
        Вернуться к программе
      </PrimaryButton>
    </WorkoutShell>
  );
}

if (hasExerciseRpe(exerciseId)) {
  return <Navigate to={basePath} replace />;
}

  return (
    <WorkoutShell>
      <Box
        component="button"
        type="button"
        onClick={() =>
          navigate(`/workout/${day}/active`)
        }
        sx={{
          display: 'flex',
          alignItems: 'center',
          gap: 0.75,
          bgcolor: 'transparent',
          border: 0,
          p: 0,
          mb: 1.5,
          color: 'text.secondary',
          cursor: 'pointer',
          alignSelf: 'flex-start',
        }}
      >
        <AppIcon
          name="arrow-left"
          size={12}
          inactive
        />

        <Typography sx={{ fontSize: 11 }}>
          НЕДЕЛЯ {selectedWeek} · ДЕНЬ {day}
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
        {exercise.name}
      </Typography>

      <Box
        sx={{
          bgcolor: '#23392E',
          borderRadius: '12px',
          p: 1.5,
          mb: 2,
        }}
      >
        <Typography
          sx={{
            fontSize: 13,
            mb: 1,
          }}
        >
          ⓘ Тестовый блок
        </Typography>

        <Typography
          sx={{
            fontSize: 11,
            lineHeight: 1.4,
            color: 'text.secondary',
          }}
        >
          Сначала выполни тестовый подход и запиши
          результат. RPE потребуется после завершения
          тестового блока.
        </Typography>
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
            fontSize: 11,
            color: 'text.secondary',
          }}
        >
          ТЕСТОВЫЕ ПОДХОДЫ
        </Typography>

        <Typography
          sx={{
            fontSize: 11,
            color: 'primary.main',
          }}
        >
          {savedTest ? 1 : 0} / 1
        </Typography>
      </Box>

      <Box
        sx={{
          bgcolor: 'background.paper',
          borderRadius: '18px',
          overflow: 'hidden',
          mb: 1.5,
        }}
      >
        <Box
          component="button"
          type="button"
          disabled={workingStarted}
          onClick={() => {
            setOpened(!opened);
            setError('');
          }}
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
            cursor: workingStarted
              ? 'default'
              : 'pointer',
          }}
        >
          {savedTest ? (
            <AppIcon
              name="circle-check"
              size={34}
            />
          ) : (
            <Box
              sx={{
                width: 32,
                height: 32,
                border: '1px solid #718080',
                borderRadius: '50%',
                display: 'grid',
                placeItems: 'center',
                flexShrink: 0,
              }}
            >
              1
            </Box>
          )}

          <Box sx={{ flex: 1 }}>
            <Typography sx={{ fontSize: 14 }}>
              Подход 1
            </Typography>

            <Typography
              sx={{
                fontSize: 12,
                color: 'text.secondary',
                mt: 0.5,
              }}
            >
              {savedTest
                ? requiresWeight
                  ? `${savedTest.weight} кг × ${savedTest.reps}`
                  : `${savedTest.reps} повторений`
                : 'Ожидает выполнения'}
            </Typography>
          </Box>

          <AppIcon
            name="chevron-right"
            size={18}
          />
        </Box>

        {opened && !workingStarted && (
          <Box
            sx={{
              p: 1.5,
              borderTop: '1px solid #354243',
            }}
          >
            <Box
              sx={{
                display: 'flex',
                gap: 1.25,
                mb: 1.5,
              }}
            >
              {requiresWeight && (
                <TextField
                  fullWidth
                  size="small"
                  label="Вес, кг"
                  value={weight}
                  onChange={(event) =>
                    setWeight(event.target.value)
                  }
                />
              )}

              <TextField
                fullWidth
                size="small"
                type="number"
                label="Повторения"
                value={reps}
                onChange={(event) =>
                  setReps(event.target.value)
                }
              />
            </Box>

            {error && (
              <Typography
                role="alert"
                sx={{
                  color: '#F08078',
                  fontSize: 12,
                  mb: 1.5,
                }}
              >
                {error}
              </Typography>
            )}

            <PrimaryButton
              onClick={handleSave}
              endIcon={
                <AppIcon
                  name="check"
                  size={17}
                  dark
                />
              }
            >
              Сохранить тестовый подход
            </PrimaryButton>
          </Box>
        )}
      </Box>

      <PrimaryButton
        disabled={!savedTest || opened}
        onClick={() =>
          navigate(
            workingStarted
              ? basePath
              : `${basePath}/rpe`
          )
        }
        endIcon={
          <AppIcon
            name="arrow-right"
            size={17}
            dark
          />
        }
      >
        {workingStarted
          ? 'Вернуться к рабочим подходам'
          : 'Ввести RPE'}
      </PrimaryButton>
    </WorkoutShell>
  );
}
