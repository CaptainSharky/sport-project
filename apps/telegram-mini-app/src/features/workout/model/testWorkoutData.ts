
export interface TestResult {
  exerciseId: number;
  exerciseName: string;
  weight: number;
  reps: number;
  rpe: number;
}

const STORAGE_KEY = 'smart-strength-test-results-v1';

// Приводим названия к единому виду.
// Например, "Подтягивания" и
// "Подтягивания (собственный вес)" — одно упражнение.
function normalizeExerciseName(name: string): string {
  return name
    .replace(/\s*\(собственный вес\)/gi, '')
    .trim()
    .toLowerCase();
}

// Получаем все сохранённые тестовые результаты.
export function getTestResults(): TestResult[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);

    if (!raw) return [];

    const parsed: unknown = JSON.parse(raw);

    if (!Array.isArray(parsed)) return [];

    return parsed.filter(
      (item): item is TestResult =>
        typeof item === 'object' &&
        item !== null &&
        typeof item.exerciseId === 'number' &&
        typeof item.exerciseName === 'string' &&
        typeof item.weight === 'number' &&
        Number.isFinite(item.weight) &&
        typeof item.reps === 'number' &&
        Number.isInteger(item.reps) &&
        item.reps > 0 &&
        typeof item.rpe === 'number' &&
        Number.isFinite(item.rpe) &&
        item.rpe >= 6 &&
        item.rpe <= 10
    );
  } catch {
    return [];
  }
}

// Находим сохранённые данные конкретного упражнения.
export function getTestResult(
  exerciseName: string
): TestResult | null {
  const name = normalizeExerciseName(exerciseName);

  return (
    getTestResults().find(
      (result) =>
        normalizeExerciseName(result.exerciseName) === name
    ) ?? null
  );
}

// Проверяем, проходило ли упражнение тестирование.
export function hasTestResult(
  exerciseName: string
): boolean {
  return getTestResult(exerciseName) !== null;
}

// Сохраняем один результат, не удаляя остальные.
export function saveTestResult(result: TestResult): void {
  const results = getTestResults();

  const name = normalizeExerciseName(result.exerciseName);

  const otherResults = results.filter(
    (item) =>
      normalizeExerciseName(item.exerciseName) !== name
  );

  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify([...otherResults, result])
  );
}

// Сохраняем несколько результатов.
// Оставляем функцию для совместимости
// с уже написанными компонентами.
export function saveTestResults(
  results: TestResult[]
): void {
  const updated = [...getTestResults()];

  for (const result of results) {
    const name = normalizeExerciseName(result.exerciseName);

    const index = updated.findIndex(
      (item) =>
        normalizeExerciseName(item.exerciseName) === name
    );

    if (index >= 0) {
      updated[index] = result;
    } else {
      updated.push(result);
    }
  }

  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify(updated)
  );
}

// Получаем первоначальное RPE.
export function getInitialRpe(
  exerciseName: string
): number | null {
  return getTestResult(exerciseName)?.rpe ?? null;
}
