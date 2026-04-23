package com.devops.agent.service.chat;

import com.devops.agent.model.auth.Conversation;
import com.devops.agent.repository.ChatMessageRepository;
import com.devops.agent.repository.ConversationRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;

import java.time.Instant;

@Service
public class ConversationService {

    private static final Logger log = LoggerFactory.getLogger(ConversationService.class);

    private final ConversationRepository conversationRepo;
    private final ChatMessageRepository messageRepo;

    public ConversationService(ConversationRepository conversationRepo,
                               ChatMessageRepository messageRepo) {
        this.conversationRepo = conversationRepo;
        this.messageRepo = messageRepo;
    }

    public Conversation create(String userId, String title) {
        String finalTitle = (title == null || title.isBlank()) ? "New Chat" : title.trim();
        Conversation c = new Conversation(userId, finalTitle);
        Conversation saved = conversationRepo.save(c);
        log.info("🆕 Conversation created for user {}: {}", userId, saved.getId());
        return saved;
    }

    public Page<Conversation> listForUser(String userId, int page, int size) {
        Pageable pageable = PageRequest.of(Math.max(0, page), Math.min(100, Math.max(1, size)));
        return conversationRepo.findByUserIdOrderByUpdatedAtDesc(userId, pageable);
    }

    public Conversation getOwned(String id, String userId) {
        return conversationRepo.findByIdAndUserId(id, userId)
                .orElseThrow(() -> new SecurityException("Conversation not found or access denied"));
    }

    public Conversation rename(String id, String userId, String newTitle) {
        Conversation c = getOwned(id, userId);
        c.setTitle(newTitle.trim());
        c.setUpdatedAt(Instant.now());
        return conversationRepo.save(c);
    }

    public void delete(String id, String userId) {
        Conversation c = getOwned(id, userId);
        messageRepo.deleteByConversationId(c.getId());
        conversationRepo.delete(c);
        log.info("🗑️ Deleted conversation {} (user {})", id, userId);
    }

    public void touch(String conversationId) {
        conversationRepo.findById(conversationId).ifPresent(c -> {
            c.setUpdatedAt(Instant.now());
            conversationRepo.save(c);
        });
    }

    public Conversation save(Conversation c) {
        return conversationRepo.save(c);
    }
}
