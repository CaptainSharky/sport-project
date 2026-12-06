package com.example.smarttrainingservice.exception;

public class TrainingNotFoundException extends IllegalArgumentException {
    public TrainingNotFoundException(String message) {
        super(message);
    }
}
