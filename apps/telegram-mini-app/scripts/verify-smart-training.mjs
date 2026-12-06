import { randomUUID } from 'node:crypto';
import assert from 'node:assert/strict';

const service = new URL(process.argv[2] ?? 'http://127.0.0.1:8080');
if (service.protocol !== 'http:' || !['localhost', '127.0.0.1', '[::1]'].includes(service.hostname) || service.pathname !== '/' || service.search || service.hash || service.username || service.password) {
  throw new Error('Use an HTTP origin mapped to an isolated local Smart Training database.');
}
const origin = `${service.origin}/api`;
const userId = randomUUID();
const counts = {};
async function request(method, path, status, body) {
  const response = await fetch(`${origin}${path}`, {
    method,
    headers: { 'X-User-Id': userId, ...(body ? { 'Content-Type': 'application/json' } : {}) },
    body: body && JSON.stringify(body),
    signal: AbortSignal.timeout(60000),
  });
  const text = await response.text();
  counts[response.status] = (counts[response.status] ?? 0) + 1;
  assert.equal(response.status, status, `${method} ${path}: ${text}`);
  return text ? JSON.parse(text) : undefined;
}
const get = (path, status = 200) => request('GET', path, status);
const send = (method, path, status, body) => request(method, path, status, body);
const bodyweight = name => name === 'Подтягивания (собственный вес)';
const exercises = await get('/exercises');
assert.equal(exercises.length, 11);
assert.equal((await get('/strength-starts/exists')).exists, false);
await get('/training-cycles/active', 204);
const starts = exercises.map(exercise => ({ exerciseId: exercise.id, weight: bodyweight(exercise.name) ? null : 60, repetitions: 6 }));
const cycle = await send('POST', '/training-cycles', 201, { strengthStartRequests: starts });
const cyclePath = `/training-cycles/${cycle.id}`;
assert.equal((await get('/training-cycles/active')).id, cycle.id);
assert.equal((await get('/strength-starts/exists')).exists, true);
assert.equal((await get(`${cyclePath}/strength-starts`)).length, 11);
let program = await get(`${cyclePath}/workouts`);
assert.equal(program.workouts.length, 27);
await get(`${cyclePath}/results`, 409);
await send('PATCH', `${cyclePath}/complete`, 409);
let validatedSettings = false;
for (const [index, item] of program.workouts.entries()) {
  const path = `/workouts/${item.workoutId}`;
  await send('POST', `${path}/start`, 204);
  let workout = await get(path);
  assert.equal(workout.status, 'IN_PROGRESS');
  if (index === 0) await send('POST', `${path}/complete`, 409);
  for (const originalExercise of workout.exercises) {
    const exercise = () => workout.exercises.find(item => item.id === originalExercise.id);
    async function saveBlock(block) {
      for (const setId of exercise().sets.filter(set => set.blockNumber === block).map(set => set.id)) {
        const set = exercise().sets.find(set => set.id === setId);
        if ((!bodyweight(exercise().exerciseName) && set.plannedWeight === null && !set.plannedWeightText) || (set.plannedReps === null && !set.plannedRepsText)) {
          throw new Error(`Missing plan: week ${workout.weekNumber}, day ${workout.dayNumber}, ${exercise().exerciseName}, block ${block}, set ${set.setNumber}`);
        }
        await send('PATCH', `/workout-sets/${set.id}`, 204, {
          actualWeight: bodyweight(exercise().exerciseName) ? null : (set.plannedWeight ?? 20),
          actualReps: exercise().exerciseId === exercises[0].id && block === 2 ? 12 : (set.plannedReps ?? 8),
        });
        workout = await get(path);
      }
    }
    const tests = exercise().sets.filter(set => set.blockNumber === 1);
    const work = exercise().sets.find(set => set.blockNumber === 2);
    await saveBlock(1);
    if (tests.length) {
      if (index === 0 && work) {
        await send('PATCH', `/workout-sets/${work.id}`, 409, { actualWeight: 60, actualReps: 6 });
        const beforeResume = await get(path);
        await send('POST', `${path}/start`, 204);
        assert.deepEqual(await get(path), beforeResume);
      }
      await send('POST', `/workout-exercises/${exercise().id}/rpe`, 204, { rpe: 8.5 });
      workout = await get(path);
      assert.equal(exercise().checkpointRpe, 8.5);
    }
    await saveBlock(2);
    assert.equal(exercise().status, 'COMPLETED');
  }
  const completed = await send('POST', `${path}/complete`, 200);
  assert.equal(completed.status, 'COMPLETED');
  assert.equal(completed.cycleCompleted, index === 26);
  if (index === 0) {
    const settings = await get('/rounding-settings');
    assert.equal(settings.length, exercises.length);
    const previous = await get(path);
    const started = program.workouts[1];
    const future = program.workouts[2];
    await send('POST', `/workouts/${started.workoutId}/start`, 204);
    const startedPath = `/workouts/${started.workoutId}`;
    const startedSnapshot = await get(startedPath);
    const futurePath = `/workouts/${future.workoutId}`;
    const futureSnapshot = await get(futurePath);
    const updatedStarts = starts.map(item => ({ ...item, weight: item.weight === null ? null : item.weight + 20 }));
    await send('PATCH', `${cyclePath}/strength-starts`, 204, { strengthStartRequests: updatedStarts });
    const storedStarts = await get(`${cyclePath}/strength-starts`);
    updatedStarts.forEach(item => assert.equal(storedStarts.find(start => start.exerciseId === item.exerciseId).weight, item.weight));
    assert.deepEqual(await get(path), previous);
    assert.deepEqual(await get(startedPath), startedSnapshot);
    const afterStrength = await get(futurePath);
    assert.notDeepEqual(afterStrength, futureSnapshot);
    const benchWeights = async () => {
      const remaining = program.workouts.slice(2);
      const details = await Promise.all(remaining.map(item => get(`/workouts/${item.workoutId}`)));
      return details.flatMap(item => item.exercises.filter(exercise => exercise.exerciseId === exercises[0].id)
        .flatMap(exercise => exercise.sets.map(set => set.plannedWeight)));
    };
    const beforeRounding = await benchWeights();
    await send('PATCH', `/rounding-settings/${exercises[0].id}`, 204, { roundingStep: 7.5 });
    assert.deepEqual(await get(path), previous);
    assert.deepEqual(await get(startedPath), startedSnapshot);
    assert.notDeepEqual(await benchWeights(), beforeRounding);
    console.log('Strength and rounding changed future plans and preserved started and completed workouts.');
    validatedSettings = true;
  }
  console.log(`Completed ${index + 1}/27 (week ${item.weekNumber}, day ${item.dayNumber})`);
}
assert(validatedSettings);
await get('/training-cycles/active', 204);
await send('PATCH', `${cyclePath}/complete`, 204);
assert.equal((await get('/workouts/history?page=0&size=100')).length, 27);
assert.equal((await get('/workouts/history?page=1&size=20')).length, 7);
const progress = await get(`/progress/exercises/${exercises[0].id}?cycleId=${cycle.id}`);
assert(progress.weeklyProgress.length > 0);
const results = await get(`${cyclePath}/results`);
assert.equal(results.exercises.length, 11);
assert.equal(results.exercises.find(item => item.exerciseId === exercises[0].id).recommendedReps, 12);
const recommendations = results.exercises.map(entry => ({ exerciseId: entry.exerciseId, weight: entry.recommendedWeight, repetitions: entry.recommendedReps }));
await send('POST', '/training-cycles', 400, { strengthStartRequests: recommendations });
const newCycle = await send('POST', '/training-cycles', 201, { strengthStartRequests: recommendations.map(entry => ({ ...entry, repetitions: entry.repetitions > 10 ? 10 : entry.repetitions })) });
assert.equal(newCycle.cycleNumber, 2);
program = await get(`/training-cycles/${newCycle.id}/workouts`);
assert.equal(program.workouts[0].weekNumber, 1);
assert(program.workouts.every(item => item.status === 'PLANNED'));
assert.equal((await get('/workouts/history?page=0&size=100')).length, 27);
assert.equal((await get('/rounding-settings')).find(s => s.exerciseId === exercises[0].id).roundingStep, 7.5);

// The current server permits starting ahead of schedule. This is intentionally on the isolated second cycle.
const future = program.workouts.at(-1);
await send('POST', `/workouts/${future.workoutId}/start`, 204);
assert.equal((await get(`/workouts/${future.workoutId}`)).status, 'IN_PROGRESS');
console.log(`Future workout can be started via REST (week ${future.weekNumber}, day ${future.dayNumber}).`);
console.log(`Verified 27 workouts, ${progress.weeklyProgress.length} progress weeks, 27 history entries and cycle 2. HTTP counts ${JSON.stringify(counts)}.`);
