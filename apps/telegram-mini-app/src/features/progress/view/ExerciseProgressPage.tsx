import { Box, Typography } from '@mui/material';
import { useNavigate, useParams } from 'react-router-dom';

import { AppIcon } from '../../../shared/ui/AppIcon';
import { WorkoutShell } from '../../../shared/ui/WorkoutShell';
import { PrimaryButton } from '../../../shared/ui/PrimaryButton';

import type {
  WeeklyExerciseProgress,
} from '../../../shared/api/trainingApiTypes';

import { useExerciseProgress } from '../model/useExerciseProgress';

function formatNumber(value: number) {
  return value.toLocaleString('ru-RU', {
    maximumFractionDigits: 2,
  });
}

function formatWeight(value: number | null) {
  return value == null
    ? '—'
    : `${formatNumber(value)} кг`;
}

type WeightChartProps = {
  weeklyProgress: WeeklyExerciseProgress[];
};

function WeightChart({
  weeklyProgress,
}: WeightChartProps) {
  const data = weeklyProgress
    .filter(
      (item): item is WeeklyExerciseProgress & {
        weight: number;
      } => item.weight != null,
    )
    .sort((a, b) => a.weekNumber - b.weekNumber);

  if (data.length === 0) {
    return (
      <Box
        sx={{
          minHeight: 150,
          display: 'grid',
          placeItems: 'center',
          textAlign: 'center',
        }}
      >
        <Typography
          sx={{
            color: 'text.secondary',
            fontSize: 13,
          }}
        >
          Пока нет данных о рабочем весе.
        </Typography>
      </Box>
    );
  }

  const width = 320;
  const height = 150;

  const left = 20;
  const right = 300;
  const top = 15;
  const bottom = 135;

  const weights = data.map(item => item.weight);

  const minWeight = Math.min(...weights);
  const maxWeight = Math.max(...weights);

  const padding = Math.max(
    (maxWeight - minWeight) * 0.15,
    1,
  );

  const min = minWeight - padding;
  const max = maxWeight + padding;

  const lastWeek = Math.max(
    9,
    ...data.map(item => item.weekNumber),
  );

  const points = data.map(item => ({
    x:
      left +
      ((item.weekNumber - 1) / (lastWeek - 1)) *
        (right - left),

    y:
      bottom -
      ((item.weight - min) / (max - min)) *
        (bottom - top),
  }));

  const line = points
    .map(point => `${point.x},${point.y}`)
    .join(' ');

  const firstPoint = points[0];
  const lastPoint = points[points.length - 1];

  const area = [
    `${firstPoint.x},${bottom}`,
    line,
    `${lastPoint.x},${bottom}`,
  ].join(' ');

  return (
    <Box sx={{ mt: 2 }}>
      <Box
        component="svg"
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label={
  `График динамики рабочего веса. ${
    data.map(item =>
      `Неделя ${item.weekNumber}, ${formatWeight(item.weight)}`
    ).join('; ')
  }`
}
        sx={{
          display: 'block',
          width: '100%',
          height: 'auto',
          overflow: 'visible',
        }}
      >
        {[30, 65, 100].map(y => (
          <line
            key={y}
            x1={left}
            x2={right}
            y1={y}
            y2={y}
            stroke="#52605D"
            strokeOpacity={0.45}
            strokeDasharray="3 5"
          />
        ))}

        {points.length > 1 && (
          <>
            <polygon
              points={area}
              fill="#314D36"
              opacity={0.85}
            />

            <polyline
              points={line}
              fill="none"
              stroke="#C8F866"
              strokeWidth={3}
              strokeLinejoin="round"
              strokeLinecap="round"
            />
          </>
        )}

        {points.map((point, index) => (
          <circle
            key={`${data[index].weekNumber}-${index}`}
            cx={point.x}
            cy={point.y}
            r={4}
            fill="#C8F866"
            stroke="#314D36"
            strokeWidth={1}
          >
            <title>
              Неделя {data[index].weekNumber}:{' '}
              {formatWeight(data[index].weight)}
            </title>
          </circle>
        ))}
      </Box>

      <Box
        sx={{
          display: 'flex',
          justifyContent: 'space-between',
          mt: 1.5,
        }}
      >
        {[1, Math.ceil(lastWeek / 2), lastWeek].map(week => (
          <Typography
            key={week}
            sx={{
              color: 'text.secondary',
              fontSize: 11,
            }}
          >
            Неделя {week}
          </Typography>
        ))}
      </Box>
    </Box>
  );
}

export function ExerciseProgressPage() {
  const navigate = useNavigate();

  const { exerciseId } = useParams<{
    exerciseId: string;
  }>();

  const {
    progress,
    loading,
    error,
    reload,
  } = useExerciseProgress(Number(exerciseId));

  const history = [...(progress?.history ?? [])].sort(
    (a, b) =>
      b.weekNumber - a.weekNumber ||
      b.dayNumber - a.dayNumber ||
      b.setNumber - a.setNumber,
  );

  const weightIncrease = progress?.weightIncrease;

  const increaseText =
    weightIncrease == null
      ? null
      : `${weightIncrease > 0 ? '+' : ''}${formatNumber(
          weightIncrease,
        )} кг`;

  return (
    <WorkoutShell>
      {/* Возвращение к списку упражнений */}
      <Box
        component="button"
        type="button"
        onClick={() => navigate('/progress')}
        sx={{
          display: 'flex',
          alignItems: 'center',
          gap: 1.5,
          bgcolor: 'transparent',
          border: 0,
          color: 'text.secondary',
          p: 0,
          mb: 1,
          cursor: 'pointer',
          textAlign: 'left',
        }}
      >
        <Typography
          component="span"
          sx={{
            color: 'primary.main',
            fontSize: 24,
            lineHeight: 1,
          }}
        >
          ←
        </Typography>

        <Typography sx={{ fontSize: 12 }}>
          ПРОГРЕСС УПРАЖНЕНИЯ
        </Typography>
      </Box>

      {loading && (
        <Typography sx={{ color: 'text.secondary' }}>
          Загрузка прогресса...
        </Typography>
      )}

      {!loading && error && (
        <Box>
          <Typography sx={{ color: 'error.main', mb: 2 }}>
            {error}
          </Typography>

          <PrimaryButton onClick={reload}>
            Повторить
          </PrimaryButton>
        </Box>
      )}

      {!loading && !error && progress && (
        <>
          {/* Название упражнения */}
          <Typography
            component="h1"
            sx={{
              fontSize: 18,
              fontWeight: 700,
              mb: 1,
            }}
          >
            {progress.exerciseName}
          </Typography>

          {/* График рабочего веса */}
          <Box
            sx={{
              bgcolor: 'background.paper',
              borderRadius: '20px',
              p: 1.5,
              mb: 1,
            }}
          >
            <Box
              sx={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                mb: 1.5,
              }}
            >
              <Typography
                sx={{
                  color: 'text.secondary',
                  fontSize: 12,
                }}
              >
                ДИНАМИКА РАБОЧЕГО ВЕСА
              </Typography>

              <AppIcon
                name="trending-up"
                size={18}
              />
            </Box>

            <Box
              sx={{
                display: 'flex',
                alignItems: 'baseline',
                flexWrap: 'wrap',
                gap: 1.5,
              }}
            >
              <Typography
                sx={{
                  fontSize: 28,
                  fontWeight: 600,
                }}
              >
                {formatWeight(progress.lastWeight)}
              </Typography>

              {increaseText !== null && (
                <Typography
                  sx={{
                    fontSize: 14,
                    fontWeight: 600,
                    color:
                      weightIncrease != null &&
                      weightIncrease > 0
                        ? 'primary.main'
                        : 'text.secondary',
                  }}
                >
                  {increaseText}
                </Typography>
              )}
            </Box>

            <WeightChart
              weeklyProgress={progress.weeklyProgress}
            />
          </Box>

          {/* Первый и последний результат */}
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
              gap: 1.25,
              mb: 1,
            }}
          >
            <Box
              sx={{
                bgcolor: '#273E30',
                borderRadius: '16px',
                p: 1.5,
              }}
            >
              <Typography
                sx={{
                  fontSize: 12,
                  color: 'text.secondary',
                  mb: 0.5,
                }}
              >
                Первый результат
              </Typography>

              <Typography
                sx={{
                  fontSize: 24,
                  fontWeight: 600,
                }}
              >
                {formatWeight(progress.firstWeight)}
              </Typography>
            </Box>

            <Box
              sx={{
                bgcolor: '#273E30',
                borderRadius: '16px',
                p: 1.5,
              }}
            >
              <Typography
                sx={{
                  fontSize: 12,
                  color: 'text.secondary',
                  mb: 0.5,
                }}
              >
                Последний результат
              </Typography>

              <Typography
                sx={{
                  fontSize: 24,
                  fontWeight: 600,
                  color: 'primary.main',
                }}
              >
                {formatWeight(progress.lastWeight)}
              </Typography>
            </Box>
          </Box>

          {/* История подходов */}
          <Typography
            sx={{
              color: 'text.secondary',
              fontSize: 12,
              mb: 1,
            }}
          >
            ИСТОРИЯ ПОДХОДОВ
          </Typography>

          {history.length === 0 && (
            <Box
              sx={{
                bgcolor: 'background.paper',
                borderRadius: '16px',
                p: 2,
              }}
            >
              <Typography
                sx={{
                  fontSize: 14,
                  color: 'text.secondary',
                }}
              >
                У тебя пока нет выполненных подходов
                по этому упражнению.
              </Typography>
            </Box>
          )}

          <Box sx={{ display: 'grid', gap: 1 }}>
            {history.map((item, index) => (
              <Box
                key={`${item.workoutId}-${item.setNumber}-${index}`}
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: 1,
                  bgcolor: 'background.paper',
                  borderRadius: '16px',
                  px: 2,
                  py: 1.5,
                }}
              >
                <Box sx={{ minWidth: 0 }}>
                  <Box
                    sx={{
                      display: 'flex',
                      alignItems: 'baseline',
                      gap: 1,
                    }}
                  >
                    <Typography
                      sx={{
                        fontSize: 14,
                        fontWeight: 600,
                      }}
                    >
                      Неделя {item.weekNumber}
                    </Typography>

                    {item.rpe != null && (
                      <Typography
                        sx={{
                          fontSize: 11,
                          color: 'text.secondary',
                        }}
                      >
                        RPE {formatNumber(item.rpe)}
                      </Typography>
                    )}
                  </Box>

                  <Typography
                    sx={{
                      fontSize: 11,
                      color: 'text.secondary',
                      mt: 0.25,
                    }}
                  >
                    День {item.dayNumber} · Подход{' '}
                    {item.setNumber}
                  </Typography>
                </Box>

                <Typography
                  sx={{
                    fontSize: 18,
                    fontWeight: 600,
                    color: 'primary.main',
                  }}
                >
                  {item.weight == null
                    ? `${item.repetitions} повт.`
                    : `${formatWeight(item.weight)} × ${item.repetitions}`}
                </Typography>
              </Box>
            ))}
          </Box>
        </>
      )}
    </WorkoutShell>
  );
}