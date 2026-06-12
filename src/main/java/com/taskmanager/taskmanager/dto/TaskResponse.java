package com.taskmanager.taskmanager.dto;

import com.taskmanager.taskmanager.model.Task;

public record TaskResponse(
        Long id,
        String title,
        String description,
        String status,
        String priority,
        UserResponse user
) {

    public static TaskResponse from(Task task) {
        return new TaskResponse(
                task.getId(),
                task.getTitle(),
                task.getDescription(),
                task.getStatus(),
                task.getPriority(),
                UserResponse.from(task.getUser())
        );
    }
}
