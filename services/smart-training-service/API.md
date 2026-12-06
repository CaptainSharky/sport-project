# API Smart Training Service

Все пользовательские операции принимают заголовок `X-User-Id` со значением UUID. В изолированном тесте Mini App передаёт UUID, полученный от Accounts Service. Для публичного прямого подключения требуется серверная проверка личности. Для JSON-запросов передавайте `Content-Type: application/json`.

## Новые маршруты

| Метод и путь | Вход | Успешный ответ |
|---|---|---|
| `GET /api/strength-starts/exists` | Заголовок пользователя | `200 StrengthStartsExistsResponse` |
| `POST /api/workouts/{workoutId}/start` | UUID тренировки | `204` |
| `POST /api/workouts/{workoutId}/complete` | UUID тренировки | `200 WorkoutCompletionResponse` |
| `GET /api/progress/exercises/{exerciseId}` | Числовой ID справочника, опциональный `cycleId` в query | `200 ExerciseProgressResponse` |
| `GET /api/training-cycles/{cycleId}/strength-starts` | UUID цикла | `200 StrengthStartResponse[]` |
| `PATCH /api/training-cycles/{cycleId}/strength-starts` | UUID цикла, `UpdateStrengthStartsRequest` | `204` |
| `GET /api/workouts/history` | `page` и `size` в query | `200 WorkoutHistoryResponse[]` |
| `GET /api/training-cycles/{cycleId}/results` | UUID завершённого цикла | `200 TrainingCycleResultsResponse` со значениями по умолчанию для нового цикла |

## Изменённые маршруты

| Метод и путь | Запрос | Успешный ответ |
|---|---|---|
| `GET /api/training-cycles/{cycleId}/workouts` | UUID цикла | `200 TrainingProgramResponse`, у каждой тренировки есть `exerciseCount` |
| `POST /api/workout-exercises/{exerciseId}/rpe` | UUID упражнения тренировки и `SubmitRpeRequest` | `204` |
| `PATCH /api/workout-sets/{setId}` | UUID подхода и `CompleteWorkoutSetRequest` | `204` |
| `PATCH /api/rounding-settings/{exerciseId}` | Числовой ID справочника и `RoundingSettingRequest` | `204` |
| `PATCH /api/training-cycles/{cycleId}/complete` | UUID цикла | `204` после всех 27 тренировок или при повторном запросе к завершённому циклу |

`POST /api/training-cycles` сохраняет ответ `201 CreateTrainingCycleResponse` и проверяет ввод по всему каталогу из 11 упражнений. Вес может быть нулём. Для подтягиваний с собственным весом допустим `null`. Повторения должны быть целыми от 1 до 10. У каждого упражнения должна быть одна запись. Следующий цикл получает новый номер и 27 тренировок со статусом `PLANNED`, начиная с недели 1. Настройки округления сохраняются между циклами. Оценки RPE хранятся в каждом цикле отдельно.

`GET /api/training-cycles/active` возвращает `200 CreateTrainingCycleResponse` или `204`, если активного цикла нет. `GET /api/workouts/{workoutId}` возвращает `200 WorkoutDetailsResponse`, включая сохранённые подходы и RPE в любой тренировке пользователя.

## DTO и примеры

UUID в примерах иллюстративные. Используйте идентификаторы из ответов API.

### Стартовые силовые

`GET /api/strength-starts/exists` проверяет записи по всем циклам пользователя. При отсутствии активного цикла фронтенд может получить UUID завершённого цикла из истории тренировок.

```json
{"exists":true}
```

Элемент массива `StrengthStartResponse[]` из `GET /api/training-cycles/{cycleId}/strength-starts`.

```json
{"exerciseId":1,"exerciseName":"Жим штанги лёжа","weight":80,"repetitions":5}
```

`UpdateStrengthStartsRequest` и `CreateTrainingCycleRequest` используют одно поле `strengthStartRequests` с элементами `StrengthStartRequest`. Этот пример изменяет два существующих показателя в активном цикле. Для создания цикла передайте все 11.

```json
{
  "strengthStartRequests":[
    {"exerciseId":1,"weight":85,"repetitions":5},
    {"exerciseId":2,"weight":null,"repetitions":8}
  ]
}
```

Успешный `CreateTrainingCycleResponse` при создании следующего цикла.

```json
{
  "id":"a6160487-72f3-4797-a647-beefb82275b1",
  "cycleNumber":2,
  "status":"ACTIVE",
  "startedAt":"2026-12-04T15:00:00Z",
  "completedAt":null
}
```

### Программа и выполнение тренировки

В `TrainingProgramResponse` массив содержит `WorkoutResponse`. Текущий ключ идентификатора тренировки в этом контракте — `workoutId`.

```json
{
  "cycleId":"a6160487-72f3-4797-a647-beefb82275b1",
  "workouts":[
    {"workoutId":"73baae06-404b-440a-8d70-7216cc66b3df","weekNumber":1,"dayNumber":1,"status":"PLANNED","exerciseCount":4}
  ]
}
```

1. Вызовите `POST /api/workouts/{workoutId}/start` без тела. Повторный вызов для `IN_PROGRESS` возвращает `204` и сохраняет время начала и результаты.
2. Получите тренировку через `GET /api/workouts/{workoutId}`. `WorkoutDetailsResponse` содержит `id`, `weekNumber`, `dayNumber`, `status`, `exercises`. Каждый `WorkoutExerciseResponse` содержит `id` для RPE, `exerciseId` из справочника, `exerciseName`, `position`, `status`, `checkpointRpe`, `sets`. Каждый `WorkoutSetResponse` содержит `id`, `blockNumber`, `setNumber`, `plannedWeight`, `plannedWeightText`, `plannedReps`, `plannedRepsText`, `actualWeight`, `actualReps`, `status`.
3. Сохраняйте подходы в порядке `blockNumber`, затем `setNumber`. В `CompleteWorkoutSetRequest` повторения должны быть положительными. Вес в килограммах допускает два десятичных знака и ноль. Для упражнения с собственным весом можно передать `null`. Тот же вес и количество повторений у сохранённого подхода в начатой тренировке дают `204`.

```json
{"actualWeight":80,"actualReps":6}
```

4. После всех подходов блока 1 отправьте `SubmitRpeRequest` по UUID упражнения тренировки. RPE от 6 до 10 включительно, с точностью до одного десятичного знака. Повтор того же числа в начатой тренировке даёт `204` без нового пересчёта. Упражнение только с рабочими подходами выполняется без RPE. Если упражнение содержит только тестовый блок, RPE завершает упражнение после выполнения его подходов.

```json
{"rpe":8.5}
```

5. Снова получите детали. Рабочие подходы образуют блок 2. Сохраняйте их последовательно. `null` в полях плана может обозначать ожидание расчёта Excel. Для собственного веса и повторений до отказа отображайте текстовые поля плана при их наличии.
6. Вызовите `POST /api/workouts/{workoutId}/complete` без тела после всех обязательных упражнений. `WorkoutCompletionResponse` возвращает `cycleCompleted: true`, если этот запрос завершил последнюю обязательную тренировку цикла. Повтор завершения возвращает исходный признак.

```json
{
  "workoutId":"73baae06-404b-440a-8d70-7216cc66b3df",
  "cycleId":"a6160487-72f3-4797-a647-beefb82275b1",
  "status":"COMPLETED",
  "cycleCompleted":false
}
```

### Прогресс и история

`GET /api/progress/exercises/1?cycleId=a6160487-72f3-4797-a647-beefb82275b1` выбирает один цикл. По умолчанию используется активный цикл, затем последний завершённый. График отсортирован по неделям. Каждая точка использует максимальный фактический вес блока 2 среди завершённых подходов недели. При равном весе выбирается первый подход по номеру дня, позиции упражнения и номеру подхода. Повторения и RPE берутся из этого результата. История перечисляет рабочие подходы в обратном порядке программы. Для собственного веса без отягощения `weight` равен `null`. При отсутствии результатов массивы пусты, а `firstWeight`, `lastWeight` и `weightIncrease` равны `null`.

```json
{
  "exerciseId":1,
  "exerciseName":"Жим штанги лёжа",
  "firstWeight":80,
  "lastWeight":80,
  "weightIncrease":0,
  "weeklyProgress":[{"weekNumber":1,"weight":80,"repetitions":6,"rpe":8.5}],
  "history":[
    {"workoutId":"73baae06-404b-440a-8d70-7216cc66b3df","cycleId":"a6160487-72f3-4797-a647-beefb82275b1",
     "weekNumber":1,"dayNumber":1,"setNumber":2,"weight":80,"repetitions":6,"rpe":8.5}
  ]
}
```

`GET /api/workouts/history?page=0&size=20` возвращает завершённые тренировки пользователя по всем циклам. Нумерация страниц с 0, размер от 1 до 100. Значения по умолчанию — 0 и 20. Массив отсортирован по убыванию даты завершения. Старые записи с `completedAt: null` идут после датированных и сортируются по убыванию номера цикла, недели и дня. UUID тренировки используется для повторного открытия деталей.

```json
[
  {"workoutId":"73baae06-404b-440a-8d70-7216cc66b3df","cycleId":"a6160487-72f3-4797-a647-beefb82275b1",
   "cycleNumber":2,"weekNumber":1,"dayNumber":1,"status":"COMPLETED","exerciseCount":4,
   "completedAt":"2026-12-04T16:00:00Z"}
]
```

### Округление и пересчёт

`RoundingSettingRequest` принимает `roundingStep` от 0.01 до 9999.99. Идентификатор упражнения берётся из пути. Поле `exerciseId` в теле по-прежнему принимается для совместимости.

```json
{"roundingStep":2.5}
```

Пересчёт использует текущие стартовые силовые, настройки округления и историю RPE цикла. Изменение стартовых силовых или округления обновляет запланированные тренировки после последней тренировки с сохранённым прогрессом или изменённым статусом. RPE обновляет оставшиеся рабочие подходы текущего упражнения, подходящие незавершённые подходы следующих упражнений и последующие запланированные тренировки. Фактические результаты сохраняются. Настройки, RPE и расчёт сохраняются атомарно. Параллельные операции изменения данных одного пользователя выполняются последовательно.

### Запуск следующего цикла

`GET /api/training-cycles/{cycleId}/results` проверяет принадлежность и завершение цикла. Для каждого упражнения сервис выбирает последнюю завершённую тренировку, в которой есть выполненный подход этого упражнения. Тренировки упорядочены по дате завершения. Старые записи без даты идут после датированных и сортируются по неделе и дню по убыванию. Среди выполненных подходов блока 2 выбранной тренировки сервис берёт подход с максимальным фактическим весом, при равном весе — с максимальным числом фактических повторений. Для упражнения с собственным весом применяется максимум повторений. Вес и повторения берутся из одного подхода. При отсутствии подходящих рабочих результатов используются стартовые значения завершённого цикла. `previousWeight` и `previousReps` содержат стартовые показатели для сравнения.

```json
{
  "cycleId":"a6160487-72f3-4797-a647-beefb82275b1",
  "exercises":[
    {"exerciseId":1,"exerciseName":"Жим штанги лёжа",
     "previousWeight":80,"previousReps":6,"recommendedWeight":95,"recommendedReps":6}
  ]
}
```

После подтверждения или редактирования фронтенд передаёт все 11 упражнений в `POST /api/training-cycles`, используя `weight` и `repetitions` из формы. Рекомендация сохраняет фактическое число повторений, включая значения выше 10. Создание цикла с таким значением возвращает `400`. До согласования правил для этого случая пользователь может вручную указать значение от 1 до 10 перед запуском. Сервис подставляет подтверждённые значения в стартовые ячейки Excel и рассчитывает отдельную программу с первой недели. История подходов и RPE остаётся в предыдущем цикле.

### Ошибки

`400` означает некорректный запрос, `403` — чужие данные, `404` — сущность отсутствует, `409` — операция недоступна в текущем состоянии. При внутренней ошибке расчёта сервис возвращает `500` с откатом транзакции.

## Соответствие экранов Figma

[Прототип SMART STRENGTH](https://www.figma.com/design/Z1VirjbCX4TDIp60PsORqX/Sport-App-Prototype--Copy-?node-id=0-1)

| № | Экран | API |
|---|---|---|
| 1 | SMART STRENGTH — начало | `GET /api/strength-starts/exists`, `GET /api/training-cycles/active` |
| 2 | Стартовые силовые показатели | `GET /api/exercises`, `POST /api/training-cycles` |
| 3 | Главная — ближайшая тренировка | `GET /api/training-cycles/active`, `GET /api/training-cycles/{cycleId}/workouts`, `GET /api/workouts/{workoutId}` |
| 4 | Моя программа | `GET /api/training-cycles/{cycleId}/workouts`, `GET /api/workouts/{workoutId}` |
| 5 | План тренировки | `GET /api/workouts/{workoutId}`, `POST /api/workouts/{workoutId}/start` |
| 6 | Начатая тренировка | `GET /api/workouts/{workoutId}`, `POST /api/workouts/{workoutId}/complete` |
| 7 | Тестовые подходы | `GET /api/workouts/{workoutId}`, `PATCH /api/workout-sets/{setId}` |
| 8 | Оценка RPE | `GET /api/workouts/{workoutId}`, `POST /api/workout-exercises/{exerciseId}/rpe` |
| 9 | Рабочие подходы заблокированы | `GET /api/workouts/{workoutId}` |
| 10 | Выполнение рабочего подхода | `GET /api/workouts/{workoutId}`, `PATCH /api/workout-sets/{setId}` |
| 11 | Подход сохранён | `PATCH /api/workout-sets/{setId}`, `GET /api/workouts/{workoutId}` |
| 12 | Тренировка завершена | `POST /api/workouts/{workoutId}/complete` |
| 13 | Прогресс упражнения | `GET /api/progress/exercises/{exerciseId}` |
| 14 | Профиль и настройки | `GET /api/training-cycles/active`, `GET /api/training-cycles/{cycleId}/workouts`, `GET` и `PATCH /api/training-cycles/{cycleId}/strength-starts` |
| 15 | История тренировок | `GET /api/workouts/history`, `GET /api/workouts/{workoutId}` |
| 16 | Мой прогресс | `GET /api/exercises`, `GET /api/progress/exercises/{exerciseId}`, `GET /api/workouts/history` |
| 17 | Округление рабочих весов | `GET /api/exercises`, `GET /api/rounding-settings`, `PATCH /api/rounding-settings/{exerciseId}` |
| 18 | Программа завершена | `POST /api/workouts/{workoutId}/complete` с `cycleCompleted: true` |
| 19 | Твои новые силовые | `GET /api/training-cycles/{cycleId}/results` для заполнения формы, `POST /api/training-cycles` для запуска после подтверждения |
| 20 | Новый тренировочный цикл | `POST /api/training-cycles`, `GET /api/training-cycles/active`, `GET /api/training-cycles/{cycleId}/workouts` |
| 21 | Actions — полезные статьи | Вне области smart-training-service |
