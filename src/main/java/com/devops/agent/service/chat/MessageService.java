package com.devops.agent.service.chat;

import com.devops.agent.model.auth.ChatMessage;
import com.devops.agent.model.auth.Conversation;
import com.devops.agent.repository.ChatMessageRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class MessageService {

    private static final Logger log = LoggerFactory.getLogger(MessageService.class);

    private final ChatMessageRepository messageRepo;
    private final ConversationService conversationService;

    public MessageService(ChatMessageRepository messageRepo,
                          ConversationService conversationService) {
        this.messageRepo = messageRepo;
        this.conversationService = conversationService;
    }

    public ChatMessage saveUserMessage(Conversation conv, String content) {
        ChatMessage msg = new ChatMessage(conv.getId(), "user", content);
        ChatMessage saved = messageRepo.save(msg);

        // Auto-generate title from first user message
        if ("New Chat".equals(conv.getTitle())) {
            conv.setTitle(generateTitle(content));
        }
        conversationService.save(conv);
        conversationService.touch(conv.getId());
        log.info("💬 User message saved in conv {}", conv.getId());
        return saved;
    }

    public ChatMessage saveAssistantMessage(String conversationId, String content) {
        ChatMessage msg = new ChatMessage(conversationId, "assistant", content);
        ChatMessage saved = messageRepo.save(msg);
        conversationService.touch(conversationId);
        return saved;
    }

    public Page<ChatMessage> list(String conversationId, int page, int size) {
        Pageable pageable = PageRequest.of(Math.max(0, page), Math.min(200, Math.max(1, size)));
        return messageRepo.findByConversationIdOrderByTimestampAsc(conversationId, pageable);
    }

    public List<ChatMessage> listAll(String conversationId) {
        return messageRepo.findByConversationIdOrderByTimestampAsc(conversationId);
    }

    /**
     * Smart title generator — takes first prompt and trims it to a short, readable title.
     * Example: "Create Dockerfile for Spring Boot" → "Create Dockerfile for Spring Boot"
     *          (or up to ~50 chars, first sentence only)
     */
    private String generateTitle(String firstPrompt) {
        if (firstPrompt == null || firstPrompt.isBlank()) return "New Chat";
        String cleaned = firstPrompt.trim().replaceAll("\\s+", " ");
        // take first sentence or first 50 chars
        int dot = cleaned.indexOf('.');
        int nl = cleaned.indexOf('\n');
        int cut = cleaned.length();
        if (dot > 0 && dot < cut) cut = dot;
        if (nl > 0 && nl < cut) cut = nl;
        if (cut > 50) cut = 50;
        String title = cleaned.substring(0, cut).trim();
        if (title.length() < cleaned.length()) title += "…";
        return title;
    }
}
