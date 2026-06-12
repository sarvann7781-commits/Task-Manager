package com.taskmanager.taskmanager.controller;

import org.springframework.beans.factory.annotation.Autowired;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.*;
import java.util.List;

import com.taskmanager.taskmanager.dto.TaskResponse;
import com.taskmanager.taskmanager.model.Task;
import com.taskmanager.taskmanager.model.User;
import com.taskmanager.taskmanager.repository.UserRepository;
import com.taskmanager.taskmanager.security.JwtUtil;
import com.taskmanager.taskmanager.service.TaskService;

@RestController
@RequestMapping("/tasks")
public class TaskController {

    @Autowired
    private TaskService service;

    @Autowired
    private UserRepository userRepository;

    private User getAuthenticatedUser(String header) {
        if (header == null || !header.startsWith("Bearer ")) {
            throw new IllegalArgumentException("Missing or invalid Authorization header");
        }

        String token = header.substring(7);
        String username = JwtUtil.extractUsername(token);
        User user = userRepository.findByUsername(username);

        if (user == null) {
            throw new IllegalArgumentException("Authenticated user not found");
        }

        return user;
    }

    // CREATE TASK (User-specific)
    @PostMapping
    public TaskResponse createTask(@RequestHeader("Authorization") String header,
                                   @Valid @RequestBody Task task) {
        User user = getAuthenticatedUser(header);
        task.setUser(user);
        return TaskResponse.from(service.createTask(task));
    }

    // GET TASKS (User-specific)
    @GetMapping
    public List<TaskResponse> getTasks(@RequestHeader("Authorization") String header) {
        User user = getAuthenticatedUser(header);
        return service.getTasksByUser(user).stream()
                .map(TaskResponse::from)
                .toList();
    }

    // UPDATE TASK
    @PutMapping("/{id}")
    public TaskResponse updateTask(@RequestHeader("Authorization") String header,
                                   @PathVariable Long id,
                                   @Valid @RequestBody Task task) {
        User user = getAuthenticatedUser(header);
        return TaskResponse.from(service.updateTask(id, task, user));
    }

    // DELETE TASK
    @DeleteMapping("/{id}")
    public void deleteTask(@RequestHeader("Authorization") String header,
                           @PathVariable Long id) {
        User user = getAuthenticatedUser(header);
        service.deleteTask(id, user);
    }
}
