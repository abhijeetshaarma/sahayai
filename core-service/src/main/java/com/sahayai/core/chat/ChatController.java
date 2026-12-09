package com.sahayai.core.chat;

import com.sahayai.core.auth.UserPrincipal;
import com.sahayai.core.chat.ChatService.ChatRequest;
import com.sahayai.core.chat.ChatService.ChatResponse;
import com.sahayai.core.chat.ChatService.GuestChatRequest;
import jakarta.validation.Valid;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/chat")
public class ChatController {

    private final ChatService chatService;

    public ChatController(ChatService chatService) {
        this.chatService = chatService;
    }

    @PostMapping
    public ChatResponse sendMessage(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody ChatRequest request
    ) {
        return chatService.handleChat(principal.userId(), request);
    }

    @PostMapping("/guest")
    public ChatResponse sendGuestMessage(@Valid @RequestBody GuestChatRequest request) {
        return chatService.handleGuestChat(request);
    }

    @GetMapping("/conversations")
    public List<Conversation> listConversations(@AuthenticationPrincipal UserPrincipal principal) {
        return chatService.listConversations(principal.userId());
    }

    @GetMapping("/conversations/{id}/messages")
    public List<Message> listMessages(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable UUID id
    ) {
        return chatService.listMessages(principal.userId(), id);
    }
}
