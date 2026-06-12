package com.taskmanager.taskmanager.dto;

import com.taskmanager.taskmanager.model.User;

public record UserResponse(Long id, String email) {

    public static UserResponse from(User user) {
        return new UserResponse(user.getId(), user.getUsername());
    }
}
