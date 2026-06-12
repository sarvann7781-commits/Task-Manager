package com.taskmanager.taskmanager.service;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import java.util.List;
import java.util.NoSuchElementException;

import com.taskmanager.taskmanager.model.Task;
import com.taskmanager.taskmanager.model.User;
import com.taskmanager.taskmanager.repository.TaskRepository;

@Service
public class TaskService {

    @Autowired
    private TaskRepository repo;

    // GET TASKS BY USER
    public List<Task> getTasksByUser(User user) {
        return repo.findByUser(user);
    }

    // CREATE
    public Task createTask(Task task) {
        return repo.save(task);
    }

    // GET ALL
    public List<Task> getAllTasks() {
        return repo.findAll();
    }

    // UPDATE
    public Task updateTask(Long id, Task updatedTask, User user) {
        Task task = repo.findByIdAndUser(id, user)
                .orElseThrow(() -> new NoSuchElementException("Task not found"));

        task.setTitle(updatedTask.getTitle());
        task.setDescription(updatedTask.getDescription());
        task.setStatus(updatedTask.getStatus());
        task.setPriority(updatedTask.getPriority());

        return repo.save(task);
    }

    // DELETE
    public void deleteTask(Long id, User user) {
        Task task = repo.findByIdAndUser(id, user)
                .orElseThrow(() -> new NoSuchElementException("Task not found"));
        repo.delete(task);
    }
}
