package com.platform.backend.models;

import jakarta.persistence.*;
import lombok.Data;
import java.time.LocalDateTime;

@Entity
@Table(name = "messages")
@Data
public class Message {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne
    @JoinColumn(name = "contact_id", nullable = false)
    private Contact contact;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private SenderType sender;

    @Column(name = "text_content", nullable = false, columnDefinition = "TEXT")
    private String textContent;

    private LocalDateTime timestamp = LocalDateTime.now();

    public enum SenderType {
        CUSTOMER, AGENT, SYSTEM
    }
}