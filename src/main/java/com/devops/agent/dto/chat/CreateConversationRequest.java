package com.devops.agent.dto.chat;


import jakarta.validation.constraints.Size;

public class CreateConversationRequest {
    @Size(max = 120)
    private String title;  // optional

    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }
}


