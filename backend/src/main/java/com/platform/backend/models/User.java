package com.platform.backend.models;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;
import java.time.LocalDateTime;

@Entity
@Table(name = "users")
@Getter
@Setter
public class User {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(unique = true, nullable = false)
    private String username;

    @Column(nullable = false)
    private String password;

    @Column(nullable = false)
    private String role; // ROLE_ADMIN, ROLE_CLIENT

    private String email;

    @Column(name = "company_id")
    private Long companyId;

    @Column(name = "created_at", updatable = false) // updatable = false se ye hamesha safe rahega
    private LocalDateTime createdAt = LocalDateTime.now();
}