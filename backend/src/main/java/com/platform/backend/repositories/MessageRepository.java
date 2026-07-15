package com.platform.backend.repositories;

import com.platform.backend.models.Message;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;

@Repository
public interface MessageRepository extends JpaRepository<Message, Long> {

    List<Message> findByContact_IdOrderByTimestampAsc(Long contactId);

    void deleteByContact_Id(Long contactId);
}