import {
  useEffect,
  useState,
  type Dispatch,
  type SetStateAction,
} from 'react';
import { Box, Typography } from '@mui/material';
import { useNavigate, useParams } from 'react-router-dom';
import { AppIcon } from '../../../shared/ui/AppIcon';
import { PrimaryButton } from '../../../shared/ui/PrimaryButton';
import { WorkoutShell } from '../../../shared/ui/WorkoutShell';
import { getWorkoutExercises } from '../model/workoutData';
import { useWorkout } from '../model/WorkoutContext';


type StepperProps = {
  title: string;
  value: number;
  setValue: Dispatch<SetStateAction<number>>;
  step: number;
  min: number;
  max: number;
};

function Stepper({
  title,
  value,
  setValue,
  step,
  min,
  max,
}: StepperProps) {
  function decrease() {
    setValue((previous) =>
      Math.max(
        min,
        Number((previous - step).toFixed(1))
      )
    );
  }

  function increase() {
    setValue((previous) =>
      Math.min(
        max,
        Number((previous + step).toFixed(1))
      )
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
          disabled={value <= min}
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
          disabled={value >= max}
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



export function ExerciseSetsPage() {
  const navigate = useNavigate();

  const { day: dayParam, id } = useParams();

  const day = Number(dayParam);
  const exerciseId = Number(id);

  const exercise = getWorkoutExercises(day).find(
    (item) => item.id === exerciseId
  );

  const {
    selectedWeek,
    activeDay,
    saved,
    saveSet,
    exerciseTests,
    hasExerciseRpe,
    clearRest,
  } = useWorkout();

  const savedCount =
    exercise && activeDay === day
      ? (saved[exercise.id]?.length ?? 0)
      : 0;

  const rpeSaved = hasExerciseRpe(exerciseId);

  const currentRpe = exerciseTests[exerciseId]?.rpe;

  const basePath =
    `/workout/${day}/exercise/${exerciseId}`;

  const [opened, setOpened] = useState(false);

  const [weight, setWeight] = useState(
    exercise?.targetWeight ?? 0
  );

  const [reps, setReps] = useState(
    exercise?.targetReps ?? 5
  );

  useEffect(() => {
    setWeight(exercise?.targetWeight ?? 0);
    setReps(exercise?.targetReps ?? 5);
    setOpened(false);
  }, [
    exercise?.id,
    day,
    selectedWeek,
    exercise?.targetWeight,
    exercise?.targetReps,
  ]);

  if (!exercise || activeDay !== day) {
    return (
      <WorkoutShell>
        <Typography sx={{ mb: 2 }}>
          Сначала начни тренировку из её плана.
        </Typography>

        <PrimaryButton
          onClick={() =>
            navigate(`/workout/${day}/plan`)
          }
        >
          К плану
        </PrimaryButton>
      </WorkoutShell>
    );
  }

  const done =
    rpeSaved && savedCount >= exercise.setCount;

  const requiresWeight =
    exercise.requiresWeight !== false;

  function handleSave() {
    if (!exercise || done || !rpeSaved || !opened) {
      return;
    }

    saveSet(exercise.id, {
      weight: requiresWeight ? weight : 0,
      reps,
    });

    clearRest();

    setOpened(false);

    setWeight(exercise.targetWeight);
    setReps(exercise.targetReps);
  }

  return (
    <WorkoutShell>
      {/* Возвращение к списку упражнений */}
      <Box
        component="button"
        type="button"
        onClick={() =>
          navigate(`/workout/${day}/active`)
        }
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
          НЕДЕЛЯ {selectedWeek} · ДЕНЬ {day}
        </Typography>
      </Box>

      {/* Название упражнения */}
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

      {/* Информация о RPE */}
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
            name={rpeSaved ? 'check' : 'lock'}
            size={18}
          />

          <Typography
            sx={{
              fontSize: 13,
              fontWeight: 600,
              color: 'primary.main',
            }}
          >
            {rpeSaved
              ? `RPE сохранён: ${currentRpe}`
              : 'Необходимо ввести RPE'}
          </Typography>
        </Box>

        <Typography
          sx={{
            fontSize: 12,
            lineHeight: 1.4,
            color: 'text.secondary',
          }}
        >
          {rpeSaved
            ? 'Выполняй рабочие подходы последовательно и сохраняй фактические результаты.'
            : 'Рабочие подходы станут доступны после выполнения тестового подхода и сохранения оценки RPE.'}
        </Typography>
      </Box>

      {/* Заголовок рабочих подходов */}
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
          {savedCount} / {exercise.setCount}
        </Typography>
      </Box>

      {/* Индикатор прогресса */}
      <Box
        sx={{
          display: 'flex',
          gap: 0.5,
          mb: 1.5,
        }}
      >
        {Array.from(
          { length: exercise.setCount },
          (_, index) => (
            <Box
              key={index}
              sx={{
                height: 5,
                flex: 1,
                borderRadius: '5px',
                bgcolor:
                  index < savedCount
                    ? 'primary.main'
                    : '#405052',
              }}
            />
          )
        )}
      </Box>

      {/* Список рабочих подходов */}
      {Array.from(
        { length: exercise.setCount },
        (_, index) => {
          const record =
            saved[exercise.id]?.[index];

          const completed = Boolean(record);

          const current =
            rpeSaved &&
            !done &&
            index === savedCount;

          const locked = !completed && !current;

          const expanded = current && opened;

          return (
            <Box
              key={index}
              sx={{
                bgcolor: expanded
                  ? '#273E30'
                  : 'background.paper',
                border: '1px solid',
                borderColor: current
                  ? '#C8F866'
                  : 'transparent',
                borderRadius: '16px',
                overflow: 'hidden',
                mb: 1.5,
                opacity: locked ? 0.65 : 1,
              }}
            >
              {/* Карточка подхода */}
              <Box
                component="button"
                type="button"
                disabled={!current}
                onClick={() =>
                  setOpened((previous) => !previous)
                }
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 1.5,
                  width: '100%',
                  minHeight: 68,
                  p: 1.5,
                  bgcolor: 'transparent',
                  border: 0,
                  color: 'text.primary',
                  textAlign: 'left',
                  cursor: current
                    ? 'pointer'
                    : 'default',
                }}
              >
                <Box
                  sx={{
                    width: 40,
                    height: 40,
                    bgcolor: '#314D36',
                    borderRadius: '10px',
                    display: 'grid',
                    placeItems: 'center',
                    flexShrink: 0,
                  }}
                >
                  {completed ? (
                    <AppIcon
                      name="circle-check"
                      size={22}
                    />
                  ) : locked ? (
                    <AppIcon
                      name="lock"
                      size={20}
                    />
                  ) : (
                    <Typography
                      sx={{
                        color: 'primary.main',
                        fontWeight: 600,
                      }}
                    >
                      {index + 1}
                    </Typography>
                  )}
                </Box>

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
                    {record
                      ? requiresWeight
                        ? `${record.weight} кг × ${record.reps}`
                        : `${record.reps} повторений`
                      : !rpeSaved
                        ? 'Ожидает ввода RPE'
                        : current
                          ? requiresWeight
                            ? `${exercise.targetWeight} кг × ${exercise.targetReps}`
                            : `${exercise.targetReps} повторений`
                          : 'Ожидает предыдущего подхода'}
                  </Typography>
                </Box>

                {current && (
                  <AppIcon
                    name="chevron-right"
                    size={18}
                  />
                )}
              </Box>

              {/* Форма текущего подхода */}
              {expanded && (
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
                      fontSize: 27,
                      fontWeight: 700,
                      textAlign: 'center',
                      mb: 2,
                    }}
                  >
                    {requiresWeight
                      ? `${exercise.targetWeight} кг × ${exercise.targetReps}`
                      : `${exercise.targetReps} повторений`}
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

                  <Box
                    sx={{
                      display: 'flex',
                      gap: 1,
                      mb: 1.5,
                    }}
                  >
                    {requiresWeight && (
                      <Stepper
                        title="Вес, кг"
                        value={weight}
                        setValue={setWeight}
                        step={2.5}
                        min={0}
                        max={500}
                      />
                    )}

                    <Stepper
                      title="Повторения"
                      value={reps}
                      setValue={setReps}
                      step={1}
                      min={1}
                      max={100}
                    />
                  </Box>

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
                    Сохранить подход
                  </PrimaryButton>
                </Box>
              )}
            </Box>
          );
        }
      )}

      {/* Кнопка возврата к тестированию */}
      {!rpeSaved && (
        <PrimaryButton
          onClick={() =>
            navigate(`${basePath}/test`)
          }
        >
          Вернуться к тестовой части
        </PrimaryButton>
      )}

      {/* Кнопка завершения упражнения */}
      {rpeSaved && (
        <PrimaryButton
          disabled={!done}
          onClick={() => {
            clearRest();
            navigate(`/workout/${day}/active`);
          }}
          endIcon={
            <AppIcon
              name="check"
              size={17}
              dark
            />
          }
        >
          Завершить упражнение
        </PrimaryButton>
      )}
    </WorkoutShell>
  );
}

