// @vitest-environment jsdom
import { act, StrictMode } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

import type {
  TrainingCycle,
  WorkoutDetails,
  WorkoutHistoryEntry,
  WorkoutSet,
} from '../shared/api/trainingTypes';

import { clearSession } from '../shared/api/authSession';
import App from './App';

vi.mock('../shared/api/apiConfig', () => ({
  API_URL: 'https://accounts.example/api/v1',
  TRAINING_BASE_URL: 'https://training.example',
}));

const userId = 'c87678ca-3f53-4d58-a83b-9dcf09f72168';
const cycleId = '4ef4ab79-8ba5-4161-b0f1-fc4e48122c5c';
const nextCycleId = '970a21c8-1ba1-42b9-bad8-a52382d2a261';
const workoutId = '293b570d-745c-4895-96b6-124bbeb3ba74';
const exerciseId = 'f7d8f410-22c0-4021-9ea1-a4c688a5acf2';
const testId = '7e8e44a4-551b-4a81-ac31-3740030c6a9c';
const workId = 'fcbacb5f-45bf-427c-8d42-6a1e2b7079cc';

const exerciseName = 'Жим штанги лёжа';

const cycle: TrainingCycle = {
  id: cycleId,
  cycleNumber: 1,
  status: 'ACTIVE',
  startedAt: '2026-12-01T10:00:00Z',
  completedAt: null,
};

const empty = () => new Response(null, { status: 204 });

let root: Root;
let container: HTMLDivElement;

beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);

  vi.stubGlobal('Telegram', {
    WebApp: {
      initData: 'user=raw%2Bdata&hash=verified',
    },
  });

  container = document.createElement('div');
  document.body.append(container);
  root = createRoot(container);
});

afterEach(async () => {
  await act(async () => root.unmount());

  container.remove();

  clearSession();
  vi.unstubAllGlobals();
});

function mockServices(
  handler: (
    path: string,
    method: string,
    body: unknown,
  ) => Response | undefined,
) {
  const requests: {
    path: string;
    method: string;
    body: unknown;
  }[] = [];

  vi.stubGlobal(
    'fetch',
    vi.fn<typeof fetch>(async (input, options) => {
      const url = new URL(String(input));
      const path = `${url.pathname}${url.search}`;
      const method = options?.method ?? 'GET';

      const body = options?.body
        ? JSON.parse(String(options.body))
        : undefined;

      const headers = new Headers(options?.headers);

      requests.push({ path, method, body });

      if (url.hostname === 'accounts.example') {
        const profile = {
          id: userId,
          telegramId: 12345,
          displayName: 'Анна',
          avatarUrl: null,
        };

        expect(headers.has('X-User-Id')).toBe(false);

        if (path === '/api/v1/auth/telegram') {
          expect(body).toEqual({
            initData: 'user=raw%2Bdata&hash=verified',
          });

          return Response.json({
            user: profile,
            expiresIn: 900,
            accessToken: 'access',
            refreshToken: 'refresh',
          });
        }

        if (path === '/api/v1/users/me') {
          expect(headers.get('Authorization')).toBe(
            'Bearer access',
          );

          return Response.json(profile);
        }
      }

      expect(url.hostname).toBe('training.example');
      expect(headers.get('X-User-Id')).toBe(userId);
      expect(headers.has('Authorization')).toBe(false);

      const response = handler(path, method, body);

      if (!response) {
        throw new Error(
          `Unexpected request ${method} ${path}`,
        );
      }

      return response;
    }),
  );

  return requests;
}

async function open(path: string) {
  window.history.replaceState(null, '', path);

  await act(async () =>
    root.render(
      <StrictMode>
        <App />
      </StrictMode>,
    ),
  );
}

async function click(label: string) {
  const button = [
    ...document.querySelectorAll('button, a'),
  ].find(element =>
    element.textContent?.trim() === label,
  );

  expect(
    button,
    document.body.textContent ?? '',
  ).toBeDefined();

  await act(async () =>
    (button as HTMLElement).click(),
  );
}

async function type(label: string, value: string) {
  const input = container.querySelector<HTMLInputElement>(
    `input[aria-label="${label}"]`,
  );

  expect(input).not.toBeNull();

  const nativeSetter = Object.getOwnPropertyDescriptor(
    HTMLInputElement.prototype,
    'value',
  )?.set;

  await act(async () => {
    nativeSetter?.call(input, value);

    input?.dispatchEvent(
      new Event('input', { bubbles: true }),
    );
  });

  expect(input?.value).toBe(value);
}

async function presented(text: string) {
  await vi.waitFor(
    () => expect(document.body.textContent).toContain(text),
    {
      timeout: 5000,
      interval: 50,
    },
  );
}

function draftSet(
  id: string,
  blockNumber: number,
  plannedWeight: number | null,
  plannedReps: number | null,
): WorkoutSet {
  return {
    id,
    blockNumber,
    setNumber: 1,
    status: 'PENDING',
    plannedWeight,
    plannedWeightText: null,
    plannedReps,
    plannedRepsText: null,
    actualWeight: null,
    actualReps: null,
  };
}

function workout(
  status: WorkoutDetails['status'],
): WorkoutDetails {
  return {
    id: workoutId,
    weekNumber: 1,
    dayNumber: 1,
    status,
    exercises: [
      {
        id: exerciseId,
        exerciseId: 1,
        exerciseName,
        position: 1,
        status: 'PENDING',
        checkpointRpe: null,
        sets: [
          draftSet(testId, 1, 50, 3),
          draftSet(workId, 2, null, null),
        ],
      },
    ],
  };
}

function program(
  status: WorkoutDetails['status'],
  id = cycleId,
) {
  return Response.json({
    cycleId: id,
    workouts: [
      {
        workoutId,
        weekNumber: 1,
        dayNumber: 1,
        exerciseCount: 1,
        status,
      },
    ],
  });
}

// TEST 1.
// Авторизация, создание программы и начало тренировки.

it(
  'signs in, creates a program and opens and starts a workout by UUID',
  async () => {
    let created = false;
    let started = false;

    const exercises = Array.from(
      { length: 11 },
      (_, index) => ({
        id: index + 1,
        name:
          index === 0
            ? exerciseName
            : `Упражнение ${index + 1}`,
      }),
    );

    const requests = mockServices(
      (path, method, body) => {
        if (path === '/api/strength-starts/exists') {
          return Response.json({ exists: created });
        }

        if (path === '/api/exercises') {
          return Response.json(exercises);
        }

        if (path === '/api/training-cycles/active') {
          return created
            ? Response.json(cycle)
            : empty();
        }

        if (path.startsWith('/api/workouts/history')) {
          return Response.json([]);
        }

        if (
          path === '/api/training-cycles' &&
          method === 'POST'
        ) {
          expect(body).toEqual({
            strengthStartRequests: exercises.map(
              exercise => ({
                exerciseId: exercise.id,
                weight: exercise.id === 2 ? null : 0,
                repetitions: 5,
              }),
            ),
          });

          created = true;

          return Response.json(cycle, {
            status: 201,
          });
        }

        if (
          path ===
          `/api/training-cycles/${cycleId}/workouts`
        ) {
          return program(
            started ? 'IN_PROGRESS' : 'PLANNED',
          );
        }

        if (path === `/api/workouts/${workoutId}`) {
          return Response.json(
            workout(
              started ? 'IN_PROGRESS' : 'PLANNED',
            ),
          );
        }

        if (
          path === `/api/workouts/${workoutId}/start` &&
          method === 'POST'
        ) {
          started = true;

          return empty();
        }
      },
    );

    await open('/');
    await presented('Начать');

    expect(
      requests.slice(0, 2).map(item => item.path),
    ).toEqual([
      '/api/v1/auth/telegram',
      '/api/v1/users/me',
    ]);

    await click('Начать');

    // Дожидаемся загрузки формы силовых показателей.

    await presented('Стартовые силовые показатели');
    await presented(exerciseName);

    await vi.waitFor(() => {
      expect(location.pathname).toBe('/setup');

      expect(
        container.querySelectorAll('input[type="number"]'),
      ).toHaveLength(21);
    });

    // Заполняем все 11 упражнений.

    for (const exercise of exercises) {
      if (exercise.id !== 2) {
        await type(`Вес: ${exercise.name}`, '0');
      }

      await type(
        `Повторения: ${exercise.name}`,
        '5',
      );
    }

    // Проверяем заполнение формы.

    for (const exercise of exercises) {
      if (exercise.id !== 2) {
        const weightInput =
          container.querySelector<HTMLInputElement>(
            `input[aria-label="Вес: ${exercise.name}"]`,
          );

        expect(weightInput?.value).toBe('0');
      }

      const repsInput =
        container.querySelector<HTMLInputElement>(
          `input[aria-label="Повторения: ${exercise.name}"]`,
        );

      expect(repsInput?.value).toBe('5');
    }

    await vi.waitFor(() => {
      const button = [
        ...container.querySelectorAll('button'),
      ].find(
        item =>
          item.textContent?.trim() ===
          'На главную страницу',
      );

      expect(button).toBeDefined();
      expect(button?.disabled).toBe(false);
    });

    // Создаём тренировочную программу.

    await click('На главную страницу');

    await vi.waitFor(() => {
      expect(
        requests.filter(
          request =>
            request.method === 'POST' &&
            request.path === '/api/training-cycles',
        ),
      ).toHaveLength(1);
    });

    expect(created).toBe(true);

    await presented('БЛИЖАЙШАЯ ТРЕНИРОВКА');

    expect(location.pathname).toBe('/home');

    // Открываем план тренировки.

    await click('Открыть тренировку');
    await presented('Начать тренировку');

    expect(location.pathname).toBe('/workout/1/plan');

    expect(
      new URLSearchParams(location.search).get(
        'workoutId',
      ),
    ).toBe(workoutId);

    // Начинаем тренировку.

    await click('Начать тренировку');
    await presented('Тестовые подходы');

    expect(location.pathname).toBe('/workout/1/active');

    expect(
      new URLSearchParams(location.search).get(
        'workoutId',
      ),
    ).toBe(workoutId);

    expect(started).toBe(true);

    expect(
      requests.filter(
        request =>
          request.method === 'POST' &&
          request.path ===
            `/api/workouts/${workoutId}/start`,
      ),
    ).toHaveLength(1);
  },
  20000,
);

// TEST 2.
// Продолжение тренировки, RPE и восстановление
// после потери ответа сервера.

it(
  'resumes saved test results, blocks work until RPE and reconciles a lost set response',
  async () => {
    const state = workout('IN_PROGRESS');
    const exercise = state.exercises[0];

    Object.assign(exercise.sets[0], {
      status: 'COMPLETED',
      actualWeight: 50,
      actualReps: 3,
    });

    exercise.status = 'IN_PROGRESS';

    const requests = mockServices(
      (path, method, body) => {
        if (path === '/api/strength-starts/exists') {
          return Response.json({ exists: true });
        }

        if (path === '/api/training-cycles/active') {
          return Response.json(cycle);
        }

        if (
          path ===
          `/api/training-cycles/${cycleId}/workouts`
        ) {
          return program(state.status);
        }

        if (path === `/api/workouts/${workoutId}`) {
          return Response.json(state);
        }

        if (
          path ===
            `/api/workout-exercises/${exerciseId}/rpe` &&
          method === 'POST'
        ) {
          expect(body).toEqual({ rpe: 8 });

          exercise.checkpointRpe = 8;

          Object.assign(exercise.sets[1], {
            plannedWeight: 82.5,
            plannedReps: 5,
          });

          return empty();
        }

        if (
          path === `/api/workout-sets/${workId}` &&
          method === 'PATCH'
        ) {
          expect(body).toEqual({
            actualWeight: 82.5,
            actualReps: 5,
          });

          Object.assign(exercise.sets[1], {
            ...(body as object),
            status: 'COMPLETED',
          });

          exercise.status = 'COMPLETED';

          throw new TypeError(
            'Connection dropped after the set was saved',
          );
        }

        if (
          path === `/api/workouts/${workoutId}/complete` &&
          method === 'POST'
        ) {
          state.status = 'COMPLETED';

          return Response.json({
            workoutId,
            cycleId,
            status: state.status,
            cycleCompleted: false,
          });
        }
      },
    );

    await open('/');
    await presented('Начать');
    await click('Начать');

    await presented('БЛИЖАЙШАЯ ТРЕНИРОВКА');
    await click('Открыть тренировку');

    await presented('Продолжить тренировку');
    await click('Продолжить тренировку');

    await presented('Нужно ввести RPE');

    expect(location.pathname).toBe('/workout/1/active');

    expect(
      new URLSearchParams(location.search).get(
        'workoutId',
      ),
    ).toBe(workoutId);

    await act(async () => root.unmount());

    clearSession();

    root = createRoot(container);

    await open(
      `/workout/1/exercise/${exerciseId}?workoutId=${workoutId}`,
    );

    await presented(
      'Рабочие подходы станут доступны после выполнения тестовых подходов и сохранения RPE.',
    );

    expect(container.textContent).not.toContain(
      'Сохранить подход',
    );

    await click('Ввести RPE');
    await presented('50 кг × 3');
    await click('Сохранить RPE');

    await presented('82.5 кг × 5 повторений');

    const rpePost = requests.findIndex(
      request => request.path.endsWith('/rpe'),
    );

    expect(rpePost).toBeGreaterThanOrEqual(0);

    expect(requests[rpePost + 1]).toMatchObject({
      method: 'GET',
      path: `/api/workouts/${workoutId}`,
    });

    const setButton = [
      ...container.querySelectorAll('button'),
    ].find(
      button =>
        button.textContent?.includes('Подход 1') &&
        button.textContent?.includes('82.5 кг'),
    );

    expect(setButton).toBeDefined();

    await act(async () => setButton!.click());

    await click('Сохранить подход');
    await presented('82.5 кг × 5');
    await presented('Завершить упражнение');

    await click('Завершить упражнение');
    await click('Завершить тренировку');
    await click('Завершить тренировку ✓');

    await presented('Тренировка завершена!');

    expect(
      requests.filter(
        request => request.method === 'PATCH',
      ),
    ).toHaveLength(1);

    expect(
      requests.some(request =>
        request.path.endsWith('/start'),
      ),
    ).toBe(false);
  },
);

// TEST 3.
// Завершение программы, рекомендации
// и создание нового тренировочного цикла.

it(
  'recovers a completed cycle, preserves the recommendation above ten and starts week one',
  async () => {
    let active: TrainingCycle | undefined;

    const exercises = Array.from(
      { length: 11 },
      (_, index) => ({
        id: index + 1,
        name:
          index === 0
            ? exerciseName
            : `Упражнение ${index + 1}`,
      }),
    );

    const recommendations = exercises.map(
      exercise => ({
        exerciseId: exercise.id,
        exerciseName: exercise.name,
        previousWeight:
          exercise.id === 2 ? null : 60,
        previousReps: 5,
        recommendedWeight:
          exercise.id === 2 ? null : 70,
        recommendedReps:
          exercise.id === 1 ? 12 : 5,
      }),
    );

    const completedWorkouts = Array.from(
      { length: 27 },
      (_, index) => ({
        workoutId:
          index === 0
            ? workoutId
            : `00000000-0000-4000-8000-${String(index).padStart(12, '0')}`,
        weekNumber: Math.floor(index / 3) + 1,
        dayNumber: index % 3 + 1,
        exerciseCount: 1,
        status: 'COMPLETED',
      }),
    );

    const nextWorkouts = completedWorkouts.map(
      (item, index) => ({
        ...item,
        workoutId: `10000000-0000-4000-8000-${String(index).padStart(12, '0')}`,
        status: 'PLANNED',
      }),
    );

    const history: WorkoutHistoryEntry[] = [
      {
        workoutId,
        cycleId,
        cycleNumber: 1,
        weekNumber: 1,
        dayNumber: 1,
        exerciseCount: 1,
        status: 'COMPLETED',
        completedAt: '2026-12-02T10:00:00Z',
      },
    ];

    const requests = mockServices(
      (path, method, body) => {
        if (path === '/api/strength-starts/exists') {
          return Response.json({ exists: true });
        }

        if (path === '/api/training-cycles/active') {
          return active
            ? Response.json(active)
            : empty();
        }

        if (path.startsWith('/api/workouts/history')) {
          return Response.json(history);
        }

        if (
          path ===
          `/api/training-cycles/${cycleId}/results`
        ) {
          return Response.json({
            cycleId,
            exercises: recommendations,
          });
        }

        if (
          path ===
          `/api/training-cycles/${cycleId}/workouts`
        ) {
          return Response.json({
            cycleId,
            workouts: completedWorkouts,
          });
        }

        if (
          path ===
          `/api/training-cycles/${nextCycleId}/workouts`
        ) {
          return Response.json({
            cycleId: nextCycleId,
            workouts: nextWorkouts,
          });
        }

        if (
          path ===
          `/api/workouts/${nextWorkouts[0].workoutId}`
        ) {
          return Response.json({
            ...workout('PLANNED'),
            id: nextWorkouts[0].workoutId,
          });
        }

        if (path === '/api/exercises') {
          return Response.json(exercises);
        }

        if (
          path === '/api/training-cycles' &&
          method === 'POST'
        ) {
          expect(body).toEqual({
            strengthStartRequests: recommendations.map(
              item => ({
                exerciseId: item.exerciseId,
                weight: item.recommendedWeight,
                repetitions:
                  item.exerciseId === 1
                    ? 10
                    : item.recommendedReps,
              }),
            ),
          });

          active = {
            ...cycle,
            id: nextCycleId,
            cycleNumber: 2,
          };

          return Response.json(active, {
            status: 201,
          });
        }
      },
    );

    await open('/');
    await presented('Начать');
    await click('Начать');

    await presented('Программа завершена!');
    await click('Обновить силовые показатели');

    await presented('70 кг × 12');

    await click('Продолжить');

    expect(
      requests.some(
        request =>
          request.method === 'POST' &&
          request.path === '/api/training-cycles',
      ),
    ).toBe(false);

    await type(
      `Повторения: ${exerciseName}`,
      '10',
    );

    await click('Продолжить');
    await presented('Новый тренировочный цикл');

    expect(location.pathname).toBe(
      '/program/new-cycle',
    );

    expect(
      new URLSearchParams(location.search).get(
        'cycleId',
      ),
    ).toBe(nextCycleId);

    await click('На главную страницу');
    await presented('Неделя 1 из 9');

    expect(location.pathname).toBe('/home');
  },
);

// TEST 4.
// Прогресс упражнений и просмотр истории тренировок.

it(
  'loads exercise progress on demand and opens historical workouts in read-only mode',
  async () => {
    const history: WorkoutHistoryEntry[] = [
      {
        workoutId,
        cycleId,
        cycleNumber: 1,
        weekNumber: 1,
        dayNumber: 1,
        exerciseCount: 1,
        status: 'COMPLETED',
        completedAt: null,
      },
    ];

    const requests = mockServices(path => {
      if (path === '/api/strength-starts/exists') {
        return Response.json({ exists: true });
      }

      if (path === '/api/training-cycles/active') {
        return Response.json(cycle);
      }

      if (
        path ===
        `/api/training-cycles/${cycleId}/workouts`
      ) {
        return program('COMPLETED');
      }

      if (path === '/api/exercises') {
        return Response.json([
          {
            id: 1,
            name: exerciseName,
          },
        ]);
      }

      if (
        path ===
        `/api/progress/exercises/1?cycleId=${cycleId}`
      ) {
        return Response.json({
          exerciseId: 1,
          exerciseName,
          firstWeight: 60,
          lastWeight: 65,
          weightIncrease: 5,
          weeklyProgress: [
            {
              weekNumber: 1,
              weight: 60,
              repetitions: 4,
              rpe: 8.5,
            },
            {
              weekNumber: 2,
              weight: 65,
              repetitions: 4,
              rpe: 8.5,
            },
          ],
          history: [
            {
              workoutId,
              cycleId,
              weekNumber: 2,
              dayNumber: 1,
              setNumber: 1,
              weight: 65,
              repetitions: 4,
              rpe: 8.5,
            },
          ],
        });
      }

      if (
        path === '/api/workouts/history?page=0&size=20'
      ) {
        return Response.json(history);
      }

      if (path === `/api/workouts/${workoutId}`) {
        return Response.json(workout('COMPLETED'));
      }
    });

    await open('/progress');
    await presented(exerciseName);

    expect(
      requests.some(item =>
        item.path.startsWith('/api/progress/'),
      ),
    ).toBe(false);

    await click(exerciseName);
    await presented('65 кг');

    expect(
      container
        .querySelector('svg[role="img"]')
        ?.getAttribute('aria-label'),
    ).toContain('Неделя 2, 65 кг');

    const backButton = [
      ...container.querySelectorAll('button'),
    ].find(button =>
      button.textContent?.includes(
        'ПРОГРЕСС УПРАЖНЕНИЯ',
      ),
    );

    expect(backButton).toBeDefined();

    await act(async () => backButton!.click());

    await click('История всех тренировок');
    await presented('Неделя 1 · День 1');

    await click(
      'Неделя 1 · День 1Тренировка завершена',
    );

    await presented('Результаты тренировки');

    expect(container.textContent).not.toContain(
      'Начать тренировку',
    );

    expect(container.textContent).not.toContain(
      'Сохранить подход',
    );
  },
);

// TEST 5.
// Сохранение настроек округления и обработка
// частичной ошибки сервера.

it(
  'saves changed rounding settings in order and retains the unsaved value after a partial error',
  async () => {
    const another = 'Жим платформы ногами';

    const settings = [
      {
        exerciseId: 1,
        roundingStep: 2.5,
      },
      {
        exerciseId: 3,
        roundingStep: 2.5,
      },
    ];

    let reject = true;

    const requests = mockServices(
      (path, method, body) => {
        if (path === '/api/strength-starts/exists') {
          return Response.json({ exists: true });
        }

        if (path === '/api/training-cycles/active') {
          return Response.json(cycle);
        }

        if (
          path ===
          `/api/training-cycles/${cycleId}/workouts`
        ) {
          return program('PLANNED');
        }

        if (path === '/api/exercises') {
          return Response.json([
            {
              id: 1,
              name: exerciseName,
            },
            {
              id: 3,
              name: another,
            },
          ]);
        }

        if (path === '/api/rounding-settings') {
          return Response.json(settings);
        }

        if (
          path === '/api/rounding-settings/1' &&
          method === 'PATCH'
        ) {
          expect(body).toEqual({
            roundingStep: 3,
          });

          settings[0].roundingStep = 3;

          return empty();
        }

        if (
          path === '/api/rounding-settings/3' &&
          method === 'PATCH'
        ) {
          expect(body).toEqual({
            roundingStep: 4,
          });

          if (reject) {
            reject = false;

            return Response.json(
              {
                detail:
                  'Пересчёт временно недоступен',
              },
              {
                status: 503,
              },
            );
          }

          settings[1].roundingStep = 4;

          return empty();
        }
      },
    );

    await open('/profile/rounding');
    await presented(another);

    const increaseStep = async (name: string) => {
      const button =
        container.querySelector<HTMLButtonElement>(
          `button[aria-label="Увеличить шаг: ${name}"]`,
        );

      expect(button).not.toBeNull();

      await act(async () => button!.click());
    };

    await increaseStep(exerciseName);

    await increaseStep(another);
    await increaseStep(another);
    await increaseStep(another);

    await click('Сохранить настройки');

    await presented(
      'Пересчёт временно недоступен',
    );

    expect(
      container.querySelector(
        `button[aria-label="Увеличить шаг: ${another}"]`,
      )?.previousElementSibling?.textContent,
    ).toBe('4');

    await click('Сохранить настройки');
    await presented('Профиль и настройки');

    expect(
      requests
        .filter(item => item.method === 'PATCH')
        .map(item => item.path),
    ).toEqual([
      '/api/rounding-settings/1',
      '/api/rounding-settings/3',
      '/api/rounding-settings/3',
    ]);
  },
);