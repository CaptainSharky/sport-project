# Отчёт о доработке smart-training-service

Рабочая ветка `feature/smart-training-completion` создана от `origin/develop` на ревизии `22a6c71ca9f071676a474ef0ec6ebf644bb0b876`. Изменения находятся в рабочем дереве этой ветки.

Новые и доработанные маршруты, фактические DTO, примеры JSON и полное сопоставление 21 экрана Figma с REST API приведены в [контрактах API](API.md).

## Бизнес-логика

- Тренировка начинается явным запросом. Фронтенд может получить сохранённое состояние после повторного открытия. Подходы выполняются по порядку, рабочий блок после тестового требует RPE, а совпадающий повтор запроса не меняет фактические результаты.
- Упражнение завершается после обязательных подходов и RPE, если есть тестовый блок. Тренировка завершается отдельным запросом. После 27-й завершённой тренировки активный цикл закрывается автоматически.
- Стартовые силовые и округление пересчитывают предстоящие запланированные тренировки. RPE пересчитывает оставшиеся подходящие подходы текущей тренировки и будущие запланированные тренировки. Все три операции используют существующий Excel-расчёт, текущие настройки и историю RPE. Операции записи одного пользователя сериализуются транзакционной блокировкой PostgreSQL.
- Прогресс считает максимум фактического рабочего веса по неделям выбранного цикла и возвращает исходные повторения и RPE. Пагинированная история показывает завершённые тренировки всех циклов. Старые даты и отсутствующее отягощение передаются как `null`.
- Исходный ключ `workoutId` в списке тренировок сохранён. RPE хранится с одним десятичным знаком по существующей схеме. API следующего цикла предлагает фактические показатели лучшего рабочего подхода из последней завершённой тренировки каждого упражнения для заполнения формы, передаёт подтверждённые показатели в стартовые ячейки Excel и сохраняет историю предыдущего цикла.

## Схема PostgreSQL

Используются имеющиеся поля `workouts.started_at`, `workouts.completed_at` и `training_cycles.completed_at`, существующее уникальное ограничение таблицы `strength_starts` и ограничение на один активный цикл пользователя. Новых миграций Liquibase нет. Источник полей тренировки — [004-create-workouts.yaml](src/main/resources/db/changelog/changes/004-create-workouts.yaml).

## Тестовые сценарии

| Набор | Сценарии |
|---|---|
| `WorkoutServiceImplTest` | Сохранение программы, повторный старт без потери времени, порядок и состояния подходов, упражнение только с рабочим блоком, RPE после непустого тестового блока, сохранение выполненных подходов при пересчёте, несовпадение структуры, владение и изменение округления без активного цикла |
| `TrainingCycleServiceImplTest` | Создание и нумерация цикла, запрет второго активного цикла, владение, завершение полного цикла и идемпотентность, выбор по весу и повторениям, ранжирование подходов с собственным весом |
| `StrengthStartServiceImplTest`, `RoundingSettingServiceImplTest` | Сохранение и получение силовых, проверка упражнения, настройки округления по умолчанию и обновление пользовательского шага |
| `WorkoutControllerIT` | Сквозное прохождение первой тренировки, восстановление прогресса, два конкурентных запроса RPE, ограничения на запись, явное завершение, автоматическое закрытие цикла со старой историей, прогресс и собственный вес, пагинация, новый цикл, запрет чтения чужого прогресса, предзаполнение 11 упражнений по лучшему рабочему подходу последней завершённой тренировки, исключение более тяжёлых подходов ранних тренировок и результатов незавершённых тренировок, одинаковые веса, собственный вес, возврат к стартовым при отсутствии результатов и проверка рекомендации выше 10 повторений при создании следующего цикла |
| `TrainingCycleControllerIT` | Изменение нескольких силовых, текущие значения, принадлежность, пересчёт силовых и округления через Excel, сохранение начатой, завершённой и пропущенной тренировок, откат при ошибке, обязательность каталога и запрет досрочного завершения |
| Остальной существующий набор | Excel, справочник упражнений, округление без цикла и запуск сервиса с Liquibase |

Для проверки завершения 27-й тренировки интеграционный тест подготавливает предыдущие 26 тренировок в PostgreSQL. Первый тренировочный день проходит через REST целиком.

## Результаты проверок

### Сборка

`./mvnw clean verify` завершилась с `BUILD SUCCESS`. Собран [исполняемый JAR](target/smart-training-service-0.0.1-SNAPSHOT.jar).

### Модульные тесты

42 тестов Surefire прошли, пропусков нет.

### Интеграционные тесты

13 тестов Failsafe прошли на PostgreSQL 17 через Testcontainers, пропусков нет. Liquibase применил восемь существующих наборов изменений.

### Checkstyle

0 нарушений. [XML-отчёт](target/checkstyle-result.xml).

### JaCoCo

Совместное покрытие основного кода составляет 94,92% строк (673 из 709), 80,18% ветвей (271 из 338) и 94,93% инструкций (3502 из 3689). [HTML-отчёт](target/site/jacoco/index.html).

## Стартовые силовые следующего цикла

`GET /api/training-cycles/{cycleId}/results` заполняет значения по умолчанию по лучшему рабочему подходу из последней завершённой тренировки каждого упражнения. Критерии — максимальный фактический вес, затем максимальное число повторений. Для собственного веса основной критерий — повторения. Рекомендации выше 10 повторений передаются как фактическое значение и требуют согласования с ограничением `POST /api/training-cycles`. Для упражнений без рабочих результатов используются стартовые показатели завершённого цикла. `POST /api/training-cycles` записывает подтверждённые или отредактированные показатели в стартовые ячейки Excel и создаёт 27 тренировок с первой недели. Действующие настройки округления применяются к новому циклу, а фактические подходы и оценки RPE остаются в истории исходного цикла.

## Изменённые и добавленные файлы

### API и документация

- [README.md](README.md)
- [API.md](API.md)
- `IMPLEMENTATION_REPORT.md`
- [ExerciseProgressController.java](src/main/java/com/example/smarttrainingservice/controller/impl/ExerciseProgressController.java)
- [StrengthStartController.java](src/main/java/com/example/smarttrainingservice/controller/impl/StrengthStartController.java)
- [TrainingErrorHandler.java](src/main/java/com/example/smarttrainingservice/controller/impl/TrainingErrorHandler.java)
- [TrainingCycleApi.java](src/main/java/com/example/smarttrainingservice/controller/TrainingCycleApi.java)
- [WorkoutApi.java](src/main/java/com/example/smarttrainingservice/controller/WorkoutApi.java)
- [TrainingCycleController.java](src/main/java/com/example/smarttrainingservice/controller/impl/TrainingCycleController.java)
- [WorkoutController.java](src/main/java/com/example/smarttrainingservice/controller/impl/WorkoutController.java)
- [ExerciseProgressResponse.java](src/main/java/com/example/smarttrainingservice/dto/ExerciseProgressResponse.java)
- [TrainingCycleResultsResponse.java](src/main/java/com/example/smarttrainingservice/dto/TrainingCycleResultsResponse.java)
- [StrengthStartResponse.java](src/main/java/com/example/smarttrainingservice/dto/StrengthStartResponse.java)
- [StrengthStartsExistsResponse.java](src/main/java/com/example/smarttrainingservice/dto/StrengthStartsExistsResponse.java)
- [UpdateStrengthStartsRequest.java](src/main/java/com/example/smarttrainingservice/dto/UpdateStrengthStartsRequest.java)
- [WorkoutCompletionResponse.java](src/main/java/com/example/smarttrainingservice/dto/WorkoutCompletionResponse.java)
- [WorkoutHistoryResponse.java](src/main/java/com/example/smarttrainingservice/dto/WorkoutHistoryResponse.java)
- [WorkoutResponse.java](src/main/java/com/example/smarttrainingservice/dto/WorkoutResponse.java)
- [TrainingConflictException.java](src/main/java/com/example/smarttrainingservice/exception/TrainingConflictException.java)
- [TrainingNotFoundException.java](src/main/java/com/example/smarttrainingservice/exception/TrainingNotFoundException.java)

### Предметная модель, репозитории и сервисы

- [Exercise.java](src/main/java/com/example/smarttrainingservice/entity/Exercise.java)
- [TrainingCycle.java](src/main/java/com/example/smarttrainingservice/entity/TrainingCycle.java)
- [RoundingSettingRepository.java](src/main/java/com/example/smarttrainingservice/repository/RoundingSettingRepository.java)
- [StrengthStartRepository.java](src/main/java/com/example/smarttrainingservice/repository/StrengthStartRepository.java)
- [TrainingCycleRepository.java](src/main/java/com/example/smarttrainingservice/repository/TrainingCycleRepository.java)
- [WorkoutExerciseRepository.java](src/main/java/com/example/smarttrainingservice/repository/WorkoutExerciseRepository.java)
- [WorkoutRepository.java](src/main/java/com/example/smarttrainingservice/repository/WorkoutRepository.java)
- [WorkoutSetRepository.java](src/main/java/com/example/smarttrainingservice/repository/WorkoutSetRepository.java)
- [ExerciseProgressService.java](src/main/java/com/example/smarttrainingservice/service/impl/ExerciseProgressService.java)
- [TrainingInput.java](src/main/java/com/example/smarttrainingservice/service/impl/TrainingInput.java)
- [StrengthStartService.java](src/main/java/com/example/smarttrainingservice/service/StrengthStartService.java)
- [TrainingCycleService.java](src/main/java/com/example/smarttrainingservice/service/TrainingCycleService.java)
- [WorkoutService.java](src/main/java/com/example/smarttrainingservice/service/WorkoutService.java)
- [RoundingSettingServiceImpl.java](src/main/java/com/example/smarttrainingservice/service/impl/RoundingSettingServiceImpl.java)
- [StrengthStartServiceImpl.java](src/main/java/com/example/smarttrainingservice/service/impl/StrengthStartServiceImpl.java)
- [TrainingCycleServiceImpl.java](src/main/java/com/example/smarttrainingservice/service/impl/TrainingCycleServiceImpl.java)
- [WorkoutServiceImpl.java](src/main/java/com/example/smarttrainingservice/service/impl/WorkoutServiceImpl.java)

### Тесты

- [TrainingCycleControllerIT.java](src/test/java/com/example/smarttrainingservice/controller/TrainingCycleControllerIT.java)
- [TrainingCycleTestFixture.java](src/test/java/com/example/smarttrainingservice/controller/TrainingCycleTestFixture.java)
- [WorkoutControllerIT.java](src/test/java/com/example/smarttrainingservice/controller/WorkoutControllerIT.java)
- [RoundingSettingServiceImplTest.java](src/test/java/com/example/smarttrainingservice/service/impl/RoundingSettingServiceImplTest.java)
- [StrengthStartServiceImplTest.java](src/test/java/com/example/smarttrainingservice/service/impl/StrengthStartServiceImplTest.java)
- [TrainingCycleServiceImplTest.java](src/test/java/com/example/smarttrainingservice/service/impl/TrainingCycleServiceImplTest.java)
- [WorkoutServiceImplTest.java](src/test/java/com/example/smarttrainingservice/service/impl/WorkoutServiceImplTest.java)
