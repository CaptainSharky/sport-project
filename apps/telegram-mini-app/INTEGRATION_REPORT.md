# Интеграция SMART STRENGTH

Smart Training проверен на ветке `feature/docker-smart-training-service`, исходный SHA `fcd6fe73a0ddf65eb167d7be6c0fa9ed45484f4e`. В рабочей копии поверх этой ревизии добавлена согласованная настройка локального CORS. [Исходный коммит](https://github.com/CaptainSharky/sport-project/commit/fcd6fe73a0ddf65eb167d7be6c0fa9ed45484f4e)

## Авторизация и данные

[Accounts API Client](src/shared/api/authSession.ts) передаёт исходный `Telegram.WebApp.initData` в `POST /api/v1/auth/telegram` при запуске. Затем получает `GET /api/v1/users/me` с Bearer-токеном и сверяет UUID из `user.id` с `id` профиля. Пара токенов хранится в памяти. При `401` защищённый запрос повторяется один раз после refresh. Параллельные `401` используют одну операцию refresh. При завершении сессии старые запросы отменяются, а состояние аккаунта и тренировок сбрасывается.

[Training API Client](src/shared/api/trainingApi.ts) использует отдельный адрес и отправляет подтверждённый UUID Accounts в `X-User-Id`. Тренировочные данные и статусы восстанавливаются с сервера. Фронтенд хранит черновики формы, вкладку выбранной недели и таймер отдыха. При неизвестном результате записи он перечитывает серверное состояние перед повторной попыткой пользователя.

Рабочий поток использует UUID тренировки, UUID упражнения внутри тренировки для RPE, UUID подхода для сохранения результата и числовой ID каталога для графиков, силовых и округления. Плановые числа и текстовые инструкции приходят из Smart Training. Рекомендации передаются из `/results` без преобразования, включая повторы выше десяти, которые пользователь может исправить перед отправкой формы.

## Карта экранов

Маршруты в колонке API указаны относительно `/api` Smart Training. Запросы к Accounts помечены отдельно. Использован [прототип Figma](https://www.figma.com/design/Z1VirjbCX4TDIp60PsORqX/Sport-App-Prototype--Copy-?node-id=0-1).

| № | Экран | Статус | API |
|---:|---|---|---|
| 1 | Начало | Подключён. Авторизация и восстановление входа | Accounts `POST /api/v1/auth/telegram`, `GET /api/v1/users/me`, `POST /api/v1/auth/refresh`. Training `GET /strength-starts/exists`, `GET /training-cycles/active`, при восстановлении `GET /training-cycles/{cycleId}/workouts`, `GET /workouts/history`, `GET /training-cycles/{cycleId}/results` |
| 2 | Стартовые силовые | Подключён. Реальный каталог и создание программы | `GET /exercises`, `GET /training-cycles/active`, `POST /training-cycles` |
| 3 | Главная | Подключён. Ближайшая тренировка и фактический прогресс | `GET /training-cycles/active`, `GET /training-cycles/{cycleId}/workouts`, `GET /workouts/{workoutId}` |
| 4 | Моя программа | Подключён. Недели, дни и статусы | `GET /training-cycles/{cycleId}/workouts`, `GET /workouts/{workoutId}` |
| 5 | План тренировки | Подключён. Числовые и текстовые значения плана | `GET /workouts/{workoutId}`, `POST /workouts/{workoutId}/start`, ссылка на `GET /progress/exercises/{exerciseId}` |
| 6 | Начатая тренировка | Подключён. Восстановление этапа по данным сервера | `GET /workouts/{workoutId}`, `POST /workouts/{workoutId}/complete`, ссылка на `GET /progress/exercises/{exerciseId}` |
| 7 | Тестовые подходы | Подключён. Запись последовательных подходов | `GET /workouts/{workoutId}`, `PATCH /workout-sets/{setId}` |
| 8 | Оценка RPE | Подключён. Чтение расчёта после сохранения | `POST /workout-exercises/{id}/rpe`, `GET /workouts/{workoutId}` |
| 9 | Заблокированные рабочие подходы | Подключён. Блокировки по порядку, RPE и наличию плана | `GET /workouts/{workoutId}` |
| 10 | Рабочие подходы | Подключён. Вес и повторения из плана, результат вводит пользователь | `GET /workouts/{workoutId}`, `PATCH /workout-sets/{setId}` |
| 11 | Таймер отдыха | Подключён. Локальный отсчёт после подтверждённой записи подхода | Использует обновлённые детали из `GET /workouts/{workoutId}` |
| 12 | Тренировка завершена | Подключён. Подтверждение в существующем диалоге | `POST /workouts/{workoutId}/complete`, при восстановлении `GET /workouts/{workoutId}` |
| 13 | Прогресс упражнения | Добавлен. График и история по выбранному циклу | `GET /progress/exercises/{exerciseId}` с опциональным `cycleId` |
| 14 | Профиль и настройки силовых | Подключён. Аккаунт, активная программа и обновление силовых | Accounts `GET /api/v1/users/me`. Training `GET /training-cycles/active`, `GET /training-cycles/{cycleId}/workouts`, `GET` и `PATCH /training-cycles/{cycleId}/strength-starts` |
| 15 | История тренировок | Добавлен. Пагинация и просмотр завершённой тренировки | `GET /workouts/history?page=…&size=20`, `GET /workouts/{workoutId}` |
| 16 | Мой прогресс | Добавлен. Каталог с переходами к графику и истории | `GET /exercises`, связанные экраны прогресса и истории |
| 17 | Округление рабочих весов | Добавлен. Последовательное сохранение изменённых шагов | `GET /exercises`, `GET /rounding-settings`, `PATCH /rounding-settings/{exerciseId}` |
| 18 | Программа завершена | Добавлен. Автозавершение на сервере и восстановление по истории | `POST /workouts/{workoutId}/complete`, `GET /training-cycles/{cycleId}/results`, `GET /training-cycles/{cycleId}/workouts` |
| 19 | Твои новые силовые | Добавлен. Рекомендации и ручная корректировка | `GET /exercises`, `GET /training-cycles/{cycleId}/results`, `POST /training-cycles` |
| 20 | Новый тренировочный цикл | Добавлен. Подтверждение и переход на главную первой недели | `POST /training-cycles`, `GET /training-cycles/active`, `GET /training-cycles/{cycleId}/workouts` |
| 21 | Actions | Вне согласованного объёма | Вкладка в существующем состоянии |

Клиент содержит все 18 подтверждённых контрактов Smart Training. `PATCH /training-cycles/{cycleId}/complete` сохранён для полноты контракта. В основном сценарии последняя тренировка автоматически завершает цикл на сервере.

## Проверки

| Проверка | Результат |
|---|---|
| TypeScript и сборка Vite | `npm run typecheck` и `npm run build` прошли. Vite сообщил о минифицированном JS-бандле больше 500 кБ |
| Vitest | 24 теста, включая запуск сессии в React, создание программы, восстановление тренировки, RPE, потерянный ответ записи, график и историю, частичную ошибку округления и следующий цикл |
| Docker | Smart Training и изолированная PostgreSQL запущены. Сервис собран из текущего кода, Liquibase применил миграции при запуске |
| Реальный REST Smart Training | 27 из 27 тренировок пройдены последовательными HTTP-запросами. Проверены 11 упражнений, блокировка до RPE, расчёт рабочих подходов, 9 недель прогресса, история, изменение предстоящих планов без изменения начатых и завершённых тренировок, рекомендации, отказ при 12 повторах, создание цикла № 2 и сохранение истории и округления |
| Реальный CORS Smart Training | `OPTIONS` с `http://localhost:5173` вернул `200` и соответствующий `Access-Control-Allow-Origin`. Origin `http://localhost:5174` получил `403`. `GET /api/exercises` вернул `200` и 11 упражнений |
| Chromium, 390 × 844 | Браузер напрямую отправил 106 запросов к реальному Smart Training. Введены показатели для 11 упражнений, завершены 4 упражнения и 19 подходов первой тренировки, сохранены 4 оценки RPE. Проверены восстановление после перезагрузки и график. Telegram SDK и Accounts в этой проверке перехвачены тестом |
| Live Accounts | Публичный HTTPS-адрес ожидается. На `localhost:18081` соединение для readiness не установилось. Для live-проверки нужен доступ к сервису и свежий запуск через Telegram |

Команды запуска и переменные окружения приведены в [README](README.md). [REST-сценарий](scripts/verify-smart-training.mjs) можно повторить с отдельной тестовой PostgreSQL.

## Изменённые файлы

Пути фронтенда указаны относительно `apps/telegram-mini-app`.

| Область | Файлы |
|---|---|
| Конфигурация и запуск | `.env.example`, `package.json`, `package-lock.json`, `README.md`, `INTEGRATION_REPORT.md` |
| Авторизация и клиент API | `src/app/SessionGate.tsx`, `src/shared/api/apiConfig.ts`, `apiClient.ts`, `authSession.ts`, `trainingApi.ts`, `trainingTypes.ts`, `useApiResource.ts`, `useAction.ts`, `writeConfirmation.ts` |
| Маршруты и общие компоненты | `src/app/router.tsx`, `src/shared/ui/AppIcon.tsx`, `BottomNav.tsx`, `RequestStatus.tsx` |
| Первый вход и программа | `src/features/onboarding/view/StrengthSetupPage.tsx`, `src/features/home/view/HomePage.tsx`, `src/features/program/model/TrainingContext.tsx`, `trainingOverview.ts`, `src/features/program/view/ProgramPage.tsx`, `CyclePages.tsx` |
| Тренировки | `src/features/workout/model/WorkoutContext.tsx`, `workoutFlow.ts`, `src/features/workout/view/WorkoutPlanPage.tsx`, `WorkoutActivePage.tsx`, `TestWorkoutPage.tsx`, `ExerciseRpePage.tsx`, `ExerciseSetsPage.tsx`, `RestPage.tsx` |
| Профиль и прогресс | `src/features/profile/view/ProfilePage.tsx`, `StrengthSettingsPage.tsx`, `RoundingSettingsPage.tsx`, `src/features/progress/view/ProgressPage.tsx`, `ExerciseProgressPage.tsx`, `WorkoutHistoryPage.tsx` |
| Тесты | `src/app/App.integration.test.tsx`, `src/features/workout/model/workoutFlow.test.ts`, `src/shared/api/trainingApi.test.ts`, `auth.integration.test.ts`, `scripts/verify-smart-training.mjs` |
| Backend | `services/smart-training-service/.env.example`, `docker-compose.yml`, `README.md`, `API.md`, `src/main/java/com/example/smarttrainingservice/config/SecurityConfig.java` |

Удалены `homeData.ts`, `workoutData.ts`, `testWorkoutData.ts`, устаревший `useProfile.ts`, тренировочное сохранение в `localStorage` и обход валидации стартовых силовых в dev.

## Оставшиеся ограничения

- **Готовность будущих тренировок.** API позволяет начать будущую тренировку, что подтвердил реальный `POST /start` для недели 9. У ответа с деталями нет отдельного признака готовности расчёта. Фронтенд блокирует запись при отсутствии необходимых числовых или текстовых полей и применяет серверный порядок подходов.
- **Прогресс подтягиваний.** Сервер подбирает недельную точку по весу. Фронтенд показывает повторения подходов, выбранных сервером, и фактическую историю. Для графика недельного максимума повторений требуется согласованное изменение серверного агрегирования.
- **Публичный запуск.** `X-User-Id` является идентификатором для доверенного теста. Для публичного запуска Smart Training требуется проверять JWT и определять UUID из проверенного токена либо сверять его с заголовком. Для реального запуска Mini App также требуются доступные с устройства HTTPS-адреса фронтенда и обоих сервисов, разрешение точного origin в обоих API и live-проверка сессии Accounts. Текущая конфигурация CORS проверена на loopback.
