import { useState } from 'react';
import { Box, Typography } from '@mui/material';
import { useNavigate, useParams } from 'react-router-dom';
import { WorkoutShell } from '../../../shared/ui/WorkoutShell';
import { PrimaryButton } from '../../../shared/ui/PrimaryButton';
import { AppIcon } from '../../../shared/ui/AppIcon';
import { getWorkoutExercises } from '../model/workoutData';
import { useWorkout } from '../model/WorkoutContext';
import { WorkoutStatusDialog } from '../../../shared/ui/WorkoutStatusDialog';
import { Dialog, DialogContent } from '@mui/material';

export function WorkoutActivePage() {
  const navigate = useNavigate();
  const { day: dayParam } = useParams();
  const day = Number(dayParam);
  
  const exercises = getWorkoutExercises(day);

  const {
  selectedWeek,
  activeDay,
  saved,
  complete,
  finish,
  hasExerciseRpe,
  isExerciseDone,
} = useWorkout();

  const [showNotice, setShowNotice] = useState(false);
  const [finishDialogOpen, setFinishDialogOpen] = useState(false);
  const [showSuccessDialog, setShowSuccessDialog] = useState(false);
  const [showIncompleteWarning, setShowIncompleteWarning] = useState(false);

  if (!exercises.length || activeDay !== day) {
    return (
      <WorkoutShell>
        <Typography sx={{ mb: 2 }}>
          Сначала начни эту тренировку из плана.
        </Typography>

        <PrimaryButton
          onClick={() => navigate(`/workout/${day}/plan`)}
        >
          К плану
        </PrimaryButton>
      </WorkoutShell>
    );
  }


  function handleFinish() {
    if (!complete) { setShowNotice(true); return; }
    finish();
    navigate('/program');
  }


  const incompleteExercises = exercises.filter(
    (exercise) => !isExerciseDone(exercise.id)
  );


  return (
    <WorkoutShell>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 1, mb: 1.5 }}>
        <Typography
          sx={{
            color: 'primary.main',
            fontSize: 11,
            mb: 1.5,
          }}
        >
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
        Тренировка {day}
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
        а затем рабочие подходы.
      </Typography>
      <Box sx={{ display: 'grid', gap: 1.25 }}>
  {exercises.map((exercise, index) => {
    const count = saved[exercise.id]?.length ?? 0;

    const rpeSaved = hasExerciseRpe(exercise.id);
    const exerciseDone = isExerciseDone(exercise.id);

    return (
      <Box
          key={exercise.id}
          component="button"
          type="button"
          onClick={() => {
            if (rpeSaved) {
              navigate(
                `/workout/${day}/exercise/${exercise.id}`
              );
            } else {
              navigate(
                `/workout/${day}/exercise/${exercise.id}/test`
              );
            }
          }}
          sx={{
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
            cursor: 'pointer',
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
              {exercise.name}
            </Typography>

            <Typography
              sx={{
                color: 'primary.main',
                fontSize: 11,
                mt: 0.25,
              }}
            >
              {exerciseDone
                ? 'Упражнение завершено'
                : rpeSaved
                  ? `RPE сохранён · ${count}/${exercise.setCount}`
                  : 'Нужно ввести RPE'}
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
      <Box sx={{ mt: 2 }}>
        {showNotice && !complete && <Typography role="alert" sx={{ color: '#F08078', fontSize: 13, mb: 1.5 }}>Запиши все подходы, чтобы завершить тренировку.</Typography>}
        <PrimaryButton endIcon={<AppIcon name="check" size={17} dark />} onClick={() => setFinishDialogOpen(true)}>Завершить тренировку</PrimaryButton>
      </Box>

      

      <WorkoutStatusDialog
        status={
          showSuccessDialog
            ? 'success'
            : finishDialogOpen
              ? 'confirm'
              : null
        }
        week={selectedWeek}
        day={day}
        onClose={() => {
          if (!showSuccessDialog) {
            setFinishDialogOpen(false);
          }
        }}
        onConfirm={() => {
          if (!complete) {
            setFinishDialogOpen(false);
            setShowIncompleteWarning(true);
            return;
          }

          finish();

          setFinishDialogOpen(false);
          setShowSuccessDialog(true);
        }}
        onSuccess={() => {
          setShowSuccessDialog(false);
          navigate('/home');
        }}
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
              },
            },
          }}
        >
          <DialogContent sx={{ p: 2.5 }}>
            <Typography
              sx={{
                fontSize: 20,
                fontWeight: 700,
                mb: 1.5,
              }}
            >
              Тренировка не завершена
            </Typography>

            <Typography
              sx={{
                fontSize: 14,
                color: 'text.secondary',
                mb: 2,
              }}
            >
              Чтобы завершить тренировку, введи RPE
              для каждого упражнения и выполни все
              запланированные подходы.
            </Typography>

            {incompleteExercises.map((exercise) => {
              const completed =
                saved[exercise.id]?.length ?? 0;

              return (
                <Box
                  key={exercise.id}
                  sx={{
                    bgcolor: '#27302F',
                    borderRadius: '12px',
                    p: 1.5,
                    mb: 1,
                  }}
                >
                  <Typography
                    sx={{
                      fontSize: 14,
                      fontWeight: 600,
                    }}
                  >
                    {exercise.name}
                  </Typography>

                  <Typography
                    sx={{
                      fontSize: 12,
                      color: 'primary.main',
                      mt: 0.5,
                    }}
                  >
                    Выполнено {completed} из {exercise.setCount}
                  </Typography>
                </Box>
              );
            })}

            <PrimaryButton
              onClick={() => setShowIncompleteWarning(false)}
            >
              Продолжить тренировку
            </PrimaryButton>
          </DialogContent>
        </Dialog>


    </WorkoutShell>
  );
}
