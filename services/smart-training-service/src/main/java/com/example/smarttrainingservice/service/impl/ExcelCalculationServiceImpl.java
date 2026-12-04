
package com.example.smarttrainingservice.service.impl;

import com.example.smarttrainingservice.calculation.ExcelCellMapping;
import com.example.smarttrainingservice.entity.RoundingSetting;
import com.example.smarttrainingservice.entity.StrengthStart;
import com.example.smarttrainingservice.entity.util.CalculatedProgram;
import com.example.smarttrainingservice.entity.util.WorkoutExerciseKey;
import com.example.smarttrainingservice.service.ExcelCalculationService;
import org.apache.poi.ss.usermodel.Cell;
import org.apache.poi.ss.usermodel.CellType;
import org.apache.poi.ss.usermodel.CellValue;
import org.apache.poi.ss.usermodel.DataFormatter;
import org.apache.poi.ss.usermodel.FormulaError;
import org.apache.poi.ss.usermodel.FormulaEvaluator;
import org.apache.poi.ss.usermodel.Row;
import org.apache.poi.ss.usermodel.Sheet;
import org.apache.poi.ss.usermodel.Workbook;
import org.apache.poi.ss.usermodel.WorkbookFactory;
import org.springframework.stereotype.Service;

import java.io.IOException;
import java.io.InputStream;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

@Service
public class ExcelCalculationServiceImpl implements ExcelCalculationService {

    @Override
    public CalculatedProgram calculateProgram(
            List<StrengthStart> strengthStarts,
            List<RoundingSetting> roundingSettings,
            Map<WorkoutExerciseKey, BigDecimal> checkpointRpes
    ) {
        try (InputStream input = getClass()
                .getResourceAsStream("/excel/training-template.xlsx")) {

            if (input == null) {
                throw new IllegalStateException("Excel-шаблон не найден");
            }

            try (Workbook workbook = WorkbookFactory.create(input)) {

                Sheet sheet = workbook.getSheet("Программа тренировок ");


                for (StrengthStart start : strengthStarts) {
                    List<Integer> rows = ExcelCellMapping.STRENGTH_START_ROWS
                            .get(start.getExercise().getName().trim());

                    if (rows == null) {
                        throw new IllegalStateException(
                                "Нет ячеек для: " + start.getExercise().getName()
                        );
                    }

                    for (Integer rowNumber : rows) {
                        Row row = sheet.getRow(rowNumber - 1);

                        Cell weightCell = row.getCell(
                                2, Row.MissingCellPolicy.CREATE_NULL_AS_BLANK
                        );

                        if (start.getWeight() != null) {
                            weightCell.setCellValue(
                                    start.getWeight().doubleValue()
                            );
                        } else {
                            weightCell.setBlank();
                        }

                        row.getCell(
                                3, Row.MissingCellPolicy.CREATE_NULL_AS_BLANK
                        ).setCellValue(start.getRepetitions());
                    }
                }

                for (RoundingSetting setting : roundingSettings) {
                    List<Integer> rows = ExcelCellMapping.STRENGTH_START_ROWS
                            .get(setting.getExercise().getName().trim());

                    if (rows == null) {
                        throw new IllegalStateException(
                                "Нет ячеек округления для: "
                                        + setting.getExercise().getName()
                        );
                    }

                    for (Integer rowNumber : rows) {
                        sheet.getRow(rowNumber - 35)
                                .getCell(4)
                                .setCellValue(
                                        setting.getRoundingStep().doubleValue()
                                );
                    }
                }

                for (Map.Entry<WorkoutExerciseKey, BigDecimal> entry
                        : checkpointRpes.entrySet()) {

                    WorkoutExerciseKey key = entry.getKey();

                    int row = 154
                            + ((key.weekNumber() - 1) / 3) * 27
                            + (key.dayNumber() - 1) * 8
                            + key.exercisePosition() - 1;

                    int column = 5
                            + ((key.weekNumber() - 1) % 3) * 7;

                    sheet.getRow(row - 1)
                            .getCell(
                                    column,
                                    Row.MissingCellPolicy.CREATE_NULL_AS_BLANK
                            )
                            .setCellValue(entry.getValue().doubleValue());
                }

                FormulaEvaluator evaluator = workbook
                        .getCreationHelper()
                        .createFormulaEvaluator();

                DataFormatter formatter = new DataFormatter();

                List<CalculatedProgram.WorkoutData> workouts =
                        new ArrayList<>();

                for (int week = 1; week <= 9; week++) {

                    int weekOffset = ((week - 1) / 3) * 27;
                    int columnOffset = ((week - 1) % 3) * 7;


                    for (int day = 1; day <= 3; day++) {

                        int firstRow = 154 + weekOffset + (day - 1) * 8;

                        List<CalculatedProgram.ExerciseData> exercises =
                                new ArrayList<>();


                        for (int position = 1; position <= 5; position++) {

                            Row row = sheet.getRow(
                                    firstRow + position - 2
                            );

                            String exerciseName = formatter
                                    .formatCellValue(
                                            row.getCell(1), evaluator
                                    )
                                    .trim();

                            if (exerciseName.isEmpty()) {
                                continue;
                            }

                            List<CalculatedProgram.SetData> sets =
                                    new ArrayList<>();

                            int nextSetNumber = 1;

                            WorkoutExerciseKey currentKey =
                                    new WorkoutExerciseKey(
                                            week, day, position
                                    );

                            for (int block = 1; block <= 2; block++) {

                                int column = columnOffset
                                        + (block == 1 ? 2 : 6);

                                CellValue countValue = evaluator.evaluate(
                                        row.getCell(column + 1)
                                );

                                if (countValue == null
                                        || countValue.getCellType()
                                        == CellType.BLANK) {
                                    continue;
                                }

                                if (countValue.getCellType()
                                        != CellType.NUMERIC) {
                                    throw new IllegalStateException(
                                            "Ошибка количества подходов: "
                                                    + row.getCell(column + 1)
                                                    .getAddress()
                                    );
                                }

                                int count = (int) countValue.getNumberValue();

                                if (count <= 0) {
                                    continue;
                                }

                                boolean waitingForRpe = false;

                                if (block == 2
                                        && !checkpointRpes.containsKey(currentKey)) {
                                    waitingForRpe = true;
                                }

                                for (int previousWeek = 1;
                                     previousWeek < week;
                                     previousWeek++) {

                                    WorkoutExerciseKey previousKey =
                                            new WorkoutExerciseKey(
                                                    previousWeek,
                                                    day,
                                                    position
                                            );

                                    if (!checkpointRpes.containsKey(previousKey)) {
                                        waitingForRpe = true;
                                        break;
                                    }
                                }

                                CellValue weightValue = evaluator.evaluate(
                                        row.getCell(column)
                                );

                                BigDecimal weight = null;
                                String weightText = null;

                                if (weightValue != null) {
                                    switch (weightValue.getCellType()) {
                                        case NUMERIC -> weight =
                                                BigDecimal.valueOf(
                                                        weightValue.getNumberValue()
                                                ).setScale(
                                                        2, RoundingMode.HALF_UP
                                                );

                                        case STRING -> weightText =
                                                weightValue.getStringValue().trim();

                                        case ERROR -> {
                                            if (!(waitingForRpe
                                                    && weightValue.getErrorValue()
                                                    == FormulaError.NA.getCode())) {
                                                throw new IllegalStateException(
                                                        "Ошибка Excel: "
                                                                + row.getCell(column)
                                                                .getAddress()
                                                );
                                            }
                                        }

                                        default -> {
                                        }
                                    }
                                }

                                CellValue repsValue = evaluator.evaluate(
                                        row.getCell(column + 2)
                                );

                                Integer repetitions = null;
                                String repetitionsText = null;

                                if (repsValue != null) {
                                    switch (repsValue.getCellType()) {
                                        case NUMERIC -> {
                                            int value = (int) repsValue
                                                    .getNumberValue();

                                            if (value > 0) {
                                                repetitions = value;
                                            } else {
                                                repetitionsText =
                                                        String.valueOf(value);
                                            }
                                        }

                                        case STRING -> repetitionsText =
                                                repsValue.getStringValue().trim();

                                        case ERROR -> {
                                            if (!(waitingForRpe
                                                    && repsValue.getErrorValue()
                                                    == FormulaError.NA.getCode())) {
                                                throw new IllegalStateException(
                                                        "Ошибка Excel: "
                                                                + row.getCell(column + 2)
                                                                .getAddress()
                                                );
                                            }
                                        }

                                        default -> {
                                        }
                                    }
                                }

                                for (int i = 0; i < count; i++) {
                                    sets.add(new CalculatedProgram.SetData(
                                            block,
                                            nextSetNumber++,
                                            weight,
                                            weightText,
                                            repetitions,
                                            repetitionsText
                                    ));
                                }
                            }

                            exercises.add(
                                    new CalculatedProgram.ExerciseData(
                                            exerciseName,
                                            position,
                                            sets
                                    )
                            );
                        }

                        workouts.add(
                                new CalculatedProgram.WorkoutData(
                                        week,
                                        day,
                                        exercises
                                )
                        );
                    }
                }

                return new CalculatedProgram(workouts);
            }

        } catch (IOException e) {
            throw new IllegalStateException(
                    "Ошибка работы с Excel", e
            );
        }
    }
}
