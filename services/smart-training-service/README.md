# Smart Training Service

Микросервис SMART STRENGTH рассчитывает программы силовых тренировок по Excel-шаблону, хранит тренировочные циклы и подходы в PostgreSQL, учитывает оценки RPE и индивидуальные шаги округления веса.

## Стек и окружение

- JDK 21 и Maven Wrapper 3.10.0. Отдельная установка Maven не требуется.
- Spring Boot 4.1.2, Spring MVC, Spring Data JPA, Spring Security 7.1.2, Liquibase 5.0.4, Apache POI 6.0.0.
- PostgreSQL 17. Docker с Compose запускает сервис и БД. Интеграционным тестам нужен работающий Docker для Testcontainers 2.0.5.
- JUnit Jupiter 6.0.3, Mockito 5.23.0, MockMvc, Maven Surefire и Failsafe.

Все команды выполняются из `services/smart-training-service`.

| Путь | Назначение |
|---|---|
| `src/main/java` | REST-контроллеры, сервисы, модели и репозитории |
| `src/main/resources/db/changelog` | Миграции схемы и каталог упражнений |
| `src/main/resources/excel` | Шаблон расчёта программы |
| `src/test/java` | Модульные классы `*Test` и интеграционные классы `*IT` |
| `pom.xml`, `checkstyle.xml` | Сборка и правила проверки Java |
| `Dockerfile`, `docker-compose.yml`, `.env.example` | Образ сервиса, локальный запуск и пример параметров подключения |

## PostgreSQL и запуск

| Переменная | Значение |
|---|---|
| `DB_URL` | По умолчанию `jdbc:postgresql://localhost:5433/training_db` |
| `DB_USERNAME` | По умолчанию `training_user` |
| `DB_PASSWORD` | Задайте локальный пароль. Compose использует его при создании базы, Spring Boot — при подключении. |

Скопируйте `.env.example` в `.env`, заполните `DB_PASSWORD` и запустите сервис вместе с PostgreSQL.

```bash
docker compose up -d --build --wait
```

Сервис доступен на `http://localhost:8080`, PostgreSQL — на `localhost:5433`. В сети Compose сервис подключается к `postgres:5432`.

### Запуск приложения через Maven

**macOS/Linux**

```bash
cp .env.example .env
# Заполните DB_PASSWORD в .env. Для шаблона используйте пароль из букв и цифр.
set -a
. ./.env
set +a
docker compose up -d --wait postgres
./mvnw spring-boot:run
```

**Windows PowerShell**

```powershell
Copy-Item .env.example .env
# Заполните DB_PASSWORD в .env, затем введите тот же пароль.
$env:DB_PASSWORD = [System.Net.NetworkCredential]::new('', (Read-Host 'Пароль PostgreSQL' -AsSecureString)).Password
docker compose up -d --wait postgres
.\mvnw.cmd spring-boot:run
```

Liquibase применяет миграции при старте. Используйте `curl http://localhost:8080/api/exercises` в macOS/Linux или `Invoke-RestMethod http://localhost:8080/api/exercises` в PowerShell для проверки. `docker compose down` остановит контейнеры и сохранит данные PostgreSQL. При повторном запуске используйте пароль, с которым инициализировали том PostgreSQL. Для внешней БД достаточно задать три переменные в окружении приложения.

Пользовательские операции принимают заголовок `X-User-Id`. Доверенный API Gateway устанавливает его после аутентификации. Контракты, DTO, примеры запросов и соответствие экранам Figma описаны в [документации API](API.md).

Тренировка завершается отдельным запросом после сохранения всех подходов и обязательного RPE. Последняя тренировка автоматически завершает цикл. Для следующего цикла сервис предлагает результат лучшего выполненного рабочего подхода из последней завершённой тренировки по каждому упражнению. После подтверждения или редактирования Excel рассчитывает программу с первой недели.

## Проверки и сборка

| Проверка | macOS/Linux | Windows PowerShell |
|---|---|---|
| Модульные тесты | `./mvnw clean test` | `.\mvnw.cmd clean test` |
| Интеграционные тесты | `./mvnw clean test-compile failsafe:integration-test failsafe:verify` | `.\mvnw.cmd clean test-compile failsafe:integration-test failsafe:verify` |
| Checkstyle | `./mvnw checkstyle:check` | `.\mvnw.cmd checkstyle:check` |
| Полная сборка | `./mvnw clean verify` | `.\mvnw.cmd clean verify` |
| Запуск собранного JAR | `java -jar target/smart-training-service-0.0.1-SNAPSHOT.jar` | `java -jar target/smart-training-service-0.0.1-SNAPSHOT.jar` |

Surefire выполняет модульные тесты до упаковки. Failsafe запускает интеграционные тесты и проверяет результат на фазе `verify`. Testcontainers поднимает собственный PostgreSQL 17, поэтому локальный Compose для этих тестов не требуется. Профиль `junit5-unit-tests` оставлен для отдельного запуска с JUnit 5. Для полного прогона используйте команду без профиля.

Checkstyle включён в фазу `validate` и проверяет основной и тестовый код. Результат записывается в `target/checkstyle-result.xml`. После полного прогона откройте `target/site/jacoco/index.html` в браузере. В той же папке находится `jacoco.xml`. Отчёт объединяет покрытие обоих наборов тестов.

## Backend CI

[Сценарий GitHub Actions](../../.github/workflows/backend-ci.yml) работает на Ubuntu с Temurin 21, Maven Wrapper и кешем Maven. Он запускается для PR в `develop` и `main`, при изменениях сервиса или сценария в этих ветках и вручную через **Run workflow**, когда сценарий доступен в ветке по умолчанию.

Сводка **Backend checks** показывает тесты, Checkstyle, JaCoCo и хеш собранной ревизии. На странице запуска откройте **Summary → Artifacts**:

- `backend-test-reports` — сформированные отчёты Surefire, Failsafe и Checkstyle, включая отчёты при ошибке сборки.
- `backend-jacoco-report` — HTML и XML покрытия, если отчёт сформировался.
- `smart-training-service-<хеш>` — исполняемый Spring Boot JAR после успешных проверок. В PR хеш соответствует ревизии слияния, которую проверил GitHub Actions.

Для запуска скачанного JAR распакуйте архив и выполните `java -jar <имя-файла>.jar` с параметрами PostgreSQL из раздела запуска.
