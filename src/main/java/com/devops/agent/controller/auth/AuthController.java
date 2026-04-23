package com.devops.agent.controller.auth;

import com.devops.agent.dto.auth.LoginRequest;
import com.devops.agent.dto.auth.SignupRequest;
import com.devops.agent.dto.auth.UserResponse;
import com.devops.agent.model.auth.User;
import com.devops.agent.security.AuthenticatedUser;
import com.devops.agent.security.CookieUtil;
import com.devops.agent.security.JwtService;
import com.devops.agent.service.auth.UserService;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private static final Logger log = LoggerFactory.getLogger(AuthController.class);

    private final UserService userService;
    private final JwtService jwtService;
    private final CookieUtil cookieUtil;

    public AuthController(UserService userService, JwtService jwtService, CookieUtil cookieUtil) {
        this.userService = userService;
        this.jwtService = jwtService;
        this.cookieUtil = cookieUtil;
    }

    @PostMapping("/signup")
    public ResponseEntity<?> signup(@Valid @RequestBody SignupRequest req,
                                    HttpServletResponse response) {
        try {
            User user = userService.register(req);
            String token = jwtService.generate(user.getId(), user.getEmail());
            cookieUtil.setAuthCookie(response, token, Math.toIntExact(jwtService.getExpirationSeconds()));
            return ResponseEntity.ok(Map.of(
                    "user", UserResponse.from(user),
                    "token", token  // convenient for Postman testing
            ));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        } catch (Exception e) {
            log.error("Signup failed", e);
            return ResponseEntity.internalServerError().body(Map.of("error", "Signup failed"));
        }
    }

    @PostMapping("/login")
    public ResponseEntity<?> login(@Valid @RequestBody LoginRequest req,
                                   HttpServletResponse response) {
        try {
            User user = userService.login(req.getEmail(), req.getPassword());
            String token = jwtService.generate(user.getId(), user.getEmail());
            cookieUtil.setAuthCookie(response, token, Math.toIntExact(jwtService.getExpirationSeconds()));
            return ResponseEntity.ok(Map.of(
                    "user", UserResponse.from(user),
                    "token", token
            ));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.status(401).body(Map.of("error", e.getMessage()));
        } catch (Exception e) {
            log.error("Login failed", e);
            return ResponseEntity.internalServerError().body(Map.of("error", "Login failed"));
        }
    }

    @PostMapping("/logout")
    public ResponseEntity<?> logout(HttpServletResponse response) {
        cookieUtil.clearAuthCookie(response);
        return ResponseEntity.ok(Map.of("message", "Logged out"));
    }

    @GetMapping("/me")
    public ResponseEntity<?> me() {
        try {
            String userId = AuthenticatedUser.getCurrentUserId();
            User user = userService.getById(userId);
            return ResponseEntity.ok(UserResponse.from(user));
        } catch (SecurityException e) {
            return ResponseEntity.status(401).body(Map.of("error", "Not authenticated"));
        }
    }
}
