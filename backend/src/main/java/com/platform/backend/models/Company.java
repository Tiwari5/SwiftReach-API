package com.platform.backend.models;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;
import java.time.LocalDateTime;

@Entity
@Table(name = "companies")
@Getter
@Setter
public class Company {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "company_name", nullable = false)
    private String companyName;

    @Column(name = "admin_email", unique = true, nullable = false)
    private String adminEmail;

    @Column(name = "password_hash", nullable = false)
    private String passwordHash;

    @Enumerated(EnumType.STRING)
    @Column(name = "plan_type")
    private PlanType planType = PlanType.GROWTH;

    @Column(name = "max_contacts")
    private int maxContacts = 200; // Default limit for Growth plan

    @Column(name = "plan_start_date", nullable = false)
    private LocalDateTime planStartDate;

    @Column(name = "plan_end_date", nullable = false)
    private LocalDateTime planEndDate;

    @Column(name = "is_active")
    private boolean isActive = true;

    @Column(name = "created_at", insertable = false, updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "total_contacts_created")
    private Long totalContactsCreated = 0L;

    @Column(name = "expiry_date")
    private LocalDateTime expiryDate;

    public enum PlanType {
        GROWTH, PRO, BUSINESS
    }
}