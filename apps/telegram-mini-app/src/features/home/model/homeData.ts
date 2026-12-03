
export interface HomeProgram {
  title: string;
  currentWeek: number;
  totalWeeks: number;
  completedWeeks: number;
  nextWorkout: {
    day: number;
    exercises: string[];
  };
}

export const mockHomeProgram: HomeProgram = {
  title: 'Основной цикл',
  currentWeek: 1,
  totalWeeks: 9,
  completedWeeks: 0,
  nextWorkout: {
    day: 1,
    exercises: [
      'Жим штанги лёжа',
      'Жим платформы ногами',
      'Подтягивания',
      'Разгибания рук на блоке',
    ],
  },
};
