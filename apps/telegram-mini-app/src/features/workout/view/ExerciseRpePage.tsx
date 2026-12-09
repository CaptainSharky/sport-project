import { useState } from 'react';
import {
  Navigate,
  useNavigate,
  useParams,
} from 'react-router-dom';

import {
  Box,
  Slider,
  Typography,
} from '@mui/material';

import { AppIcon } from '../../../shared/ui/AppIcon';
import { PrimaryButton } from '../../../shared/ui/PrimaryButton';
import { WorkoutShell } from '../../../shared/ui/WorkoutShell';

import { exerciseStage, orderedSets, TEST_BLOCK } from '../model/workoutFlow';
import { useAction } from '../../../shared/api/useAction';
import { RequestStatus } from '../../../shared/ui/RequestStatus';
import { useWorkout } from '../model/WorkoutContext';

export function ExerciseRpePage() {
  const navigate = useNavigate();
  const { exerciseId } = useParams();
  const { workout, saveRpe } = useWorkout();
  const [rpe, setRpe] = useState(8);
  const action = useAction();
  const exercise = workout.exercises.find(item => item.id === exerciseId);
  const basePath = `/workout/${workout.id}/exercise/${exerciseId}`;

  if (workout.status !== 'IN_PROGRESS') return <Navigate to={`/workout/${workout.id}/plan`} replace />;
  if (!exercise) return <Navigate to={`/workout/${workout.id}/active`} replace />;
  const stage = exerciseStage(exercise);
  if (stage !== 'rpe' && !action.busy) return <Navigate to={stage === 'test' ? `${basePath}/test` : basePath} replace />;
  const tests = orderedSets(exercise).filter(set => set.blockNumber === TEST_BLOCK);
  const currentExerciseId = exercise.id;

  function handleSave() {
    void action.run(async () => {
      await saveRpe(currentExerciseId, rpe);
      navigate(basePath, { replace: true });
    });
  }

  return (
    <WorkoutShell>
      <Box
        component="button"
        type="button"
        onClick={() => navigate(`${basePath}/test`)}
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
          НЕДЕЛЯ {workout.weekNumber} · ДЕНЬ {workout.dayNumber}
        </Typography>
      </Box>

      <Box
        sx={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          mb: 1,
        }}
      >
        <Box
          sx={{
            width: 76,
            height: 76,
            borderRadius: '50%',
            bgcolor: '#344E32',
            display: 'grid',
            placeItems: 'center',
            mb: 1,
          }}
        >
          <svg
            width="28"
            height="28"
            viewBox="0 0 24 24"
            fill="none"
            stroke="#C8F866"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M5 19a10 10 0 1 1 14 0" />
            <path d="m12 15 4-6" />
            <circle cx="12" cy="15" r="1" />
          </svg>
        </Box>

        <Typography
          component="h1"
          sx={{
            fontSize: 20,
            fontWeight: 700,
          }}
        >
          Оценка RPE
        </Typography>
      </Box>

      <Typography
        sx={{
          fontSize: 12,
          lineHeight: 1.4,
          color: 'text.secondary',
          mb: 1,
        }}
      >
        Тестовые подходы упражнения
        «{exercise.exerciseName}» завершены.
        Оцени их сложность.
      </Typography>

      <Box
        sx={{
          bgcolor: 'background.paper',
          borderRadius: '14px',
          p: 1.5,
          mb: 1,
        }}
      >
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            gap: 0.75,
            mb: 1,
          }}
        >
          <AppIcon
            name="check"
            size={14}
            inactive
          />

          <Typography sx={{ fontSize: 13 }}>
            Тестовая часть
          </Typography>
        </Box>

        {tests.map(set => (
          <Box key={set.id} sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <Typography sx={{ color: 'text.secondary', fontSize: 11 }}>Подход {set.setNumber}</Typography>
            <Typography sx={{ fontSize: 11 }}>{set.actualWeight === null ? 'Свой вес' : `${set.actualWeight} кг`} × {set.actualReps}</Typography>
          </Box>
        ))}
      </Box>

      <Box
        sx={{
          bgcolor: '#23392E',
          borderRadius: '14px',
          p: 1.5,
        }}
      >
        <Box
          sx={{
            display: 'flex',
            alignItems: 'flex-start',
            gap: 2,
            mb: 1,
          }}
        >
          <Typography
            sx={{
              fontSize: 16,
              lineHeight: 1.4,
              maxWidth: 145,
            }}
          >
            Насколько тебе было тяжело сделать подход?
          </Typography>

          <Typography
            sx={{
              color: 'primary.main',
              fontSize: 18,
              fontWeight: 700,
            }}
          >
            {rpe.toFixed(1)}
          </Typography>
        </Box>

        <Slider
          value={rpe}
          min={6}
          max={10}
          step={0.1}
          disabled={action.busy}
          aria-label="Оценка сложности RPE"
          onChange={(_, value) => {
            if (typeof value === 'number') {
              setRpe(value);
            }
          }}
          sx={{
            color: '#C8F866',
            height: 8,
            mt: 1,
            mb: 0.5,

            '& .MuiSlider-rail': {
              bgcolor: '#526563',
              opacity: 0.5,
            },

            '& .MuiSlider-track': {
              border: 'none',
            },

            '& .MuiSlider-thumb': {
              width: 24,
              height: 24,
              bgcolor: '#F3F6F5',
              boxShadow: 'none',
            },
          }}
        />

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
            6 · Легко
          </Typography>

          <Typography
            sx={{
              fontSize: 12,
              color: 'text.secondary',
            }}
          >
            10 · Отказ
          </Typography>
        </Box>

        <RequestStatus error={action.error} />
        <PrimaryButton disabled={action.busy} onClick={handleSave}
          endIcon={
            <AppIcon
              name="arrow-right"
              size={17}
              dark
            />
          }
        >
          {action.busy ? 'Рассчитываем подходы…' : 'Сохранить RPE и рассчитать подходы'}
        </PrimaryButton>
      </Box>
    </WorkoutShell>
  );
}
