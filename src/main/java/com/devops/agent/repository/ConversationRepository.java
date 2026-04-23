package com.devops.agent.repository;


import com.devops.agent.model.auth.Conversation;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.mongodb.repository.MongoRepository;
import java.util.Optional;

public interface ConversationRepository extends MongoRepository<Conversation, String> {
    Page<Conversation> findByUserIdOrderByUpdatedAtDesc(String userId, Pageable pageable);
    Optional<Conversation> findByIdAndUserId(String id, String userId);
    void deleteByIdAndUserId(String id, String userId);
}
