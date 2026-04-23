package com.devops.agent.controller.chat;

import com.devops.agent.dto.chat.CreateConversationRequest;
import com.devops.agent.dto.chat.RenameRequest;
import com.devops.agent.dto.chat.SendMessageRequest;
import com.devops.agent.model.auth.ChatMessage;
import com.devops.agent.model.auth.Conversation;
import com.devops.agent.security.AuthenticatedUser;
import com.devops.agent.service.chat.ConversationService;
import com.devops.agent.service.chat.MessageService;
import jakarta.validation.Valid;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.domain.Page;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/chat")
public class ChatController {

    private static final Logger log = LoggerFactory.getLogger(ChatController.class);

    private final ConversationService conversationService;
    private final MessageService messageService;

    public ChatController(ConversationService conversationService,
                          MessageService messageService) {
        this.conversationService = conversationService;
        this.messageService = messageService;
    }

    // ===== Conversations =====

    @GetMapping("/conversations")
    public ResponseEntity<?> listConversations(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "30") int size) {
        String userId = AuthenticatedUser.getCurrentUserId();
        Page<Conversation> result = conversationService.listForUser(userId, page, size);
        return ResponseEntity.ok(Map.of(
                "items", result.getContent(),
                "page", result.getNumber(),
                "totalPages", result.getTotalPages(),
                "totalItems", result.getTotalElements()
        ));
    }

    @PostMapping("/conversations")
    public ResponseEntity<?> createConversation(@Valid @RequestBody(required = false) CreateConversationRequest req) {
        String userId = AuthenticatedUser.getCurrentUserId();
        String title = (req == null) ? null : req.getTitle();
        Conversation c = conversationService.create(userId, title);
        return ResponseEntity.ok(c);
    }

    @PatchMapping("/conversations/{id}/rename")
    public ResponseEntity<?> rename(@PathVariable String id,
                                    @Valid @RequestBody RenameRequest req) {
        String userId = AuthenticatedUser.getCurrentUserId();
        try {
            Conversation c = conversationService.rename(id, userId, req.getTitle());
            return ResponseEntity.ok(c);
        } catch (SecurityException e) {
            return ResponseEntity.status(404).body(Map.of("error", e.getMessage()));
        }
    }

    @DeleteMapping("/conversations/{id}")
    public ResponseEntity<?> delete(@PathVariable String id) {
        String userId = AuthenticatedUser.getCurrentUserId();
        try {
            conversationService.delete(id, userId);
            return ResponseEntity.ok(Map.of("message", "Deleted"));
        } catch (SecurityException e) {
            return ResponseEntity.status(404).body(Map.of("error", e.getMessage()));
        }
    }

    // ===== Messages =====

    @GetMapping("/conversations/{id}/messages")
    public ResponseEntity<?> listMessages(@PathVariable String id,
                                          @RequestParam(defaultValue = "0") int page,
                                          @RequestParam(defaultValue = "100") int size) {
        String userId = AuthenticatedUser.getCurrentUserId();
        try {
            conversationService.getOwned(id, userId); // authorization check
            Page<ChatMessage> result = messageService.list(id, page, size);
            return ResponseEntity.ok(Map.of(
                    "items", result.getContent(),
                    "page", result.getNumber(),
                    "totalPages", result.getTotalPages(),
                    "totalItems", result.getTotalElements()
            ));
        } catch (SecurityException e) {
            return ResponseEntity.status(404).body(Map.of("error", e.getMessage()));
        }
    }

    /**
     * Saves a user message + optional assistant reply.
     * This is a PERSISTENCE endpoint — your existing AI features call their own endpoints.
     * Frontend flow:
     *   1. POST user message here (saves + auto-titles)
     *   2. Call your existing AI endpoint (unchanged)
     *   3. POST assistant reply here with role="assistant"
     */
    @PostMapping("/conversations/{id}/messages")
    public ResponseEntity<?> sendMessage(@PathVariable String id,
                                         @RequestParam(defaultValue = "user") String role,
                                         @Valid @RequestBody SendMessageRequest req) {
        String userId = AuthenticatedUser.getCurrentUserId();
        try {
            Conversation conv = conversationService.getOwned(id, userId);
            ChatMessage saved;
            if ("assistant".equalsIgnoreCase(role)) {
                saved = messageService.saveAssistantMessage(conv.getId(), req.getContent());
            } else {
                saved = messageService.saveUserMessage(conv, req.getContent());
            }
            return ResponseEntity.ok(saved);
        } catch (SecurityException e) {
            return ResponseEntity.status(404).body(Map.of("error", e.getMessage()));
        } catch (Exception e) {
            log.error("Failed to save message", e);
            return ResponseEntity.internalServerError().body(Map.of("error", "Failed to save message"));
        }
    }
}
