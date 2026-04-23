package com.devops.agent.service.auth;

import com.devops.agent.dto.auth.SignupRequest;
import com.devops.agent.model.auth.User;
import com.devops.agent.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

@Service
public class UserService {

    private static final Logger log = LoggerFactory.getLogger(UserService.class);

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    public UserService(UserRepository userRepository, PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    public User register(SignupRequest req) {
        String email = req.getEmail().trim().toLowerCase();
        if (userRepository.existsByEmail(email)) {
            throw new IllegalArgumentException("Email already registered");
        }
        validatePassword(req.getPassword());

        User user = new User(
                req.getFullName().trim(),
                email,
                passwordEncoder.encode(req.getPassword())
        );
        User saved = userRepository.save(user);
        log.info("✅ New user registered: {}", saved.getEmail());
        return saved;
    }

    public User login(String email, String rawPassword) {
        String normalized = email.trim().toLowerCase();
        User user = userRepository.findByEmail(normalized)
                .orElseThrow(() -> new IllegalArgumentException("Invalid credentials"));

        if (!passwordEncoder.matches(rawPassword, user.getPasswordHash())) {
            throw new IllegalArgumentException("Invalid credentials");
        }
        log.info("✅ User logged in: {}", user.getEmail());
        return user;
    }

    public User getById(String id) {
        return userRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("User not found"));
    }

    private void validatePassword(String pwd) {
        if (pwd.length() < 8) throw new IllegalArgumentException("Password too short (min 8)");
        boolean hasLetter = pwd.chars().anyMatch(Character::isLetter);
        boolean hasDigit  = pwd.chars().anyMatch(Character::isDigit);
        if (!hasLetter || !hasDigit) {
            throw new IllegalArgumentException("Password must contain letters and digits");
        }
    }
}
