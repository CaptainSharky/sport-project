import { expect, it } from 'vitest';
import type { WorkoutExercise, WorkoutSet } from '../../../shared/api/trainingTypes';
import { availableSet, exerciseStage, parseActualSet, plannedSet } from './workoutFlow';

const planned: WorkoutSet = {
  id: 'one', blockNumber: 2, setNumber: 1, plannedWeight: null,
  plannedWeightText: 'Свой вес', plannedReps: null, plannedRepsText: 'До отказа',
  actualWeight: null, actualReps: null, status: 'PENDING',
};
const exercise: WorkoutExercise = {
  id: 'uuid', exerciseId: 2, exerciseName: 'Подтягивания (собственный вес)', position: 1,
  status: 'PENDING', checkpointRpe: null, sets: [planned],
};

it('allows a text-only plan with no test block and accepts own body weight', () => {
  expect(exerciseStage(exercise)).toBe('work');
  expect(availableSet(exercise)?.id).toBe('one');
  expect(plannedSet(planned, true)).toBe('Свой вес × До отказа');
  expect(parseActualSet('', '8', true)).toEqual({ actualWeight: null, actualReps: 8 });
});

it('holds later sets when the first pending set is missing calculations', () => {
  const incomplete = { ...planned, plannedRepsText: null };
  expect(availableSet({ ...exercise, sets: [{ ...planned, id: 'two', setNumber: 2 }, incomplete] })).toBeUndefined();
});

it('requires RPE after the last test even for a test-only exercise', () => {
  const tested: WorkoutSet = { ...planned, blockNumber: 1, status: 'COMPLETED', actualReps: 5 };
  expect(exerciseStage({ ...exercise, sets: [tested] })).toBe('rpe');
  expect(availableSet({ ...exercise, sets: [tested, planned] })).toBeUndefined();
});
