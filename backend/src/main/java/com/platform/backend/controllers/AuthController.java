package com.platform.backend.controllers;

import com.platform.backend.models.User;
import com.platform.backend.repositories.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.Map;
import java.util.Optional;

@RestController
@RequestMapping("/api/auth")
@CrossOrigin(origins = "*")
public class AuthController {

    @Autowired
    private UserRepository userRepository;

    @PostMapping("/login")
    public ResponseEntity<?> login(@RequestBody Map<String, String> payload) {
        String username = payload.get("username");
        String password = payload.get("password");

        Optional<User> userOpt = userRepository.findByUsername(username);

        if (userOpt.isPresent()) {
            User user = userOpt.get();
            // Project Testing Phase standard clear-text comparison matching
            if (user.getPassword().equals(password)) {
                Map<String, Object> response = new HashMap<>();
                response.put("status", "SUCCESS");
                response.put("role", user.getRole()); // ROLE_ADMIN ya ROLE_CLIENT
                response.put("username", user.getUsername());
                response.put("companyId", user.getCompanyId());
                return new ResponseEntity<>(response, HttpStatus.OK);
            }
        }

        Map<String, String> errorResponse = new HashMap<>();
        errorResponse.put("error", "Invalid Username or Password!");
        return new ResponseEntity<>(errorResponse, HttpStatus.UNAUTHORIZED);
    }
}