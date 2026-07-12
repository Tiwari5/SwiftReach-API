package com.platform.backend.repositories;

import com.platform.backend.models.Contact;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Repository
public interface ContactRepository extends JpaRepository<Contact, Long> {

    List<Contact> findByCompany_Id(Long companyId);

    /**
     * ⚡ FIX: Changed to NATIVE SQL QUERY to completely bypass Java Enum casting validation errors
     */
    @Transactional
    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query(value = "UPDATE contacts SET chat_status = :status WHERE id = :id AND company_id = :companyId", nativeQuery = true)
    int updateContactStatusIsolated(@Param("id") Long id, @Param("status") String status, @Param("companyId") Long companyId);
}