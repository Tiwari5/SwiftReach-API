package com.platform.backend.controllers;

import com.platform.backend.models.Contact;
import com.platform.backend.models.Message;
import com.platform.backend.repositories.ContactRepository;
import com.platform.backend.repositories.MessageRepository;
import com.twilio.Twilio;
import jakarta.transaction.Transactional;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/contacts")
@CrossOrigin(origins = "*", allowedHeaders = "*", methods = {RequestMethod.GET, RequestMethod.POST, RequestMethod.PUT, RequestMethod.DELETE, RequestMethod.OPTIONS})
public class ChatController {

    // 🚀 🔥 TWILIO MASTER CREDENTIALS KEYS LOCK
    // TODO: Apne Twilio Console se real values yahan replace kar lena bhai!
    private static final String TWILIO_ACCOUNT_SID = System.getenv("TWILIO_SID") != null ? System.getenv("TWILIO_SID") : "YOUR_DUMMY_SID_FOR_GITHUB";
    private static final String TWILIO_AUTH_TOKEN = System.getenv("TWILIO_TOKEN") != null ? System.getenv("TWILIO_TOKEN") : "YOUR_DUMMY_TOKEN_FOR_GITHUB";
    private static final String TWILIO_SANDBOX_NUMBER = "+14155238886"; // Universal sender format

    @Autowired
    private ContactRepository contactRepository;

    @Autowired
    private MessageRepository messageRepository;

    @Autowired
    private JdbcTemplate jdbcTemplate;

    // Static Block to automatically initialize Twilio SDK connection pooling on startup
    static {
        try {
            Twilio.init(TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN);
            System.out.println("📶 Twilio Global WhatsApp Cloud Gateway initialized successfully.");
        } catch (Exception e) {
            System.out.println("❌ Critical: Twilio initialization token credentials error.");
        }
    }

    /**
     * 🛰️ UTILITY METHOD: Direct real-time message dispatcher payload trigger to actual phone lines
     */
    private void dispatchRealWhatsAppMessage(String recipientPhone, String messageBody) {
        try {
            // Numbers cleaning mapping: Ensures international prefix format is appended properly
            String cleanPhone = recipientPhone.replaceAll("[^0-9]", "");
            if (!cleanPhone.startsWith("91") && cleanPhone.length() == 10) {
                cleanPhone = "91" + cleanPhone;
            }

            com.twilio.rest.api.v2010.account.Message.creator(
                    new com.twilio.type.PhoneNumber("whatsapp:+" + cleanPhone),
                    new com.twilio.type.PhoneNumber("whatsapp:" + TWILIO_SANDBOX_NUMBER),
                    messageBody
            ).create();

            System.out.println("🛰️ Live Stream Delivered: Packet dispatched to whatsapp:+" + cleanPhone);
        } catch (Exception e) {
            System.err.println("❌ Twilio Network/Opt-in drop bypass check log: " + e.getMessage());
        }
    }

    private void checkAndCreateIsReadColumn() {
        try {
            jdbcTemplate.execute("ALTER TABLE messages ADD COLUMN is_read BOOLEAN DEFAULT false");
        } catch (Exception e) {
            // Column already exists, safe to ignore
        }
    }

    @GetMapping
    public ResponseEntity<?> getAllContactsForCompany(@RequestHeader("X-Company-Id") Long companyId) {
        checkAndCreateIsReadColumn();
        try {
            String sql = "SELECT c.id, c.name, c.phone_number, c.chat_status, c.updated_at, " +
                    "(SELECT COUNT(*) FROM messages m WHERE m.contact_id = c.id AND m.sender = 'CUSTOMER' AND m.is_read = false) as unseen_count, " +
                    "(SELECT m.text_content FROM messages m WHERE m.contact_id = c.id ORDER BY m.timestamp DESC LIMIT 1) as last_message " +
                    "FROM contacts c WHERE c.company_id = ? ORDER BY c.updated_at DESC";

            List<Map<String, Object>> contactsWithStats = jdbcTemplate.queryForList(sql, companyId);
            return ResponseEntity.ok(contactsWithStats);
        } catch (Exception e) {
            e.printStackTrace();
            return ResponseEntity.status(500).body("Error parsing contacts matrix feed");
        }
    }

    @GetMapping("/messages/{contactId}")
    public ResponseEntity<?> getChatHistory(@PathVariable Long contactId, @RequestHeader("X-Company-Id") Long companyId) {
        checkAndCreateIsReadColumn();
        try {
            List<Long> authCheck = jdbcTemplate.query("SELECT id FROM contacts WHERE id = ? AND company_id = ? LIMIT 1", (rs, rowNum) -> rs.getLong("id"), contactId, companyId);
            if (authCheck.isEmpty()) {
                return ResponseEntity.status(403).body("Unauthorized trace context.");
            }

            jdbcTemplate.update("UPDATE messages SET is_read = true WHERE contact_id = ? AND sender = 'CUSTOMER'", contactId);
            List<Message> messages = messageRepository.findByContact_IdOrderByTimestampAsc(contactId);
            return ResponseEntity.ok(messages);
        } catch (Exception e) {
            return ResponseEntity.status(500).body("Error parsing chats.");
        }
    }

    /**
     * ⚡ UPDATE CONTACT STATUS (OPEN / RESOLVED)
     * 🔥 FIXED: Added explicit transactional propagation bounds straight to controller level proxy handler
     */
    /**
     * ⚡ UPDATE CONTACT STATUS (OPEN / RESOLVED)
     */
    @Transactional
    @PutMapping("/{contactId}/status")
    public ResponseEntity<?> updateContactStatus(
            @PathVariable Long contactId,
            @RequestParam("status") String status,
            @RequestHeader("X-Company-Id") Long companyId) {
        try {
            String upperStatus = status.toUpperCase().trim();

            // Fires native status modifier
            int rowsUpdated = contactRepository.updateContactStatusIsolated(contactId, upperStatus, companyId);

            if (rowsUpdated > 0) {
                jdbcTemplate.update("UPDATE contacts SET updated_at = ? WHERE id = ?", java.time.LocalDateTime.now(), contactId);
                return ResponseEntity.ok().body(Map.of("status", "SUCCESS", "message", "Status updated to " + upperStatus));
            } else {
                return ResponseEntity.status(404).body("Contact parameters row context not found.");
            }
        } catch (Exception e) {
            e.printStackTrace();
            return ResponseEntity.status(500).body("Internal Engine Write Failure: " + e.getMessage());
        }
    }

    @PostMapping("/inbound-mock")
    public ResponseEntity<?> receiveInboundWebhookMessage(
            @RequestBody Map<String, String> payload,
            @RequestHeader("X-Company-Id") Long companyId) {
        checkAndCreateIsReadColumn();
        try {
            String customerName = payload.get("name") != null ? payload.get("name").trim() : "Customer";
            String phoneNumber = payload.get("phone") != null ? payload.get("phone").trim().replaceAll("[^0-9]", "") : "";
            String messageText = payload.get("message") != null ? payload.get("message").trim() : "";

            if (phoneNumber.isEmpty() || messageText.isEmpty()) {
                return ResponseEntity.badRequest().body("Required parameters missing.");
            }

            LocalDateTime now = LocalDateTime.now();

            String upsertContactSql = "INSERT INTO contacts (name, phone_number, chat_status, company_id, updated_at) " +
                    "VALUES (?, ?, 'OPEN', ?, ?) " +
                    "ON DUPLICATE KEY UPDATE chat_status = 'OPEN', name = VALUES(name), updated_at = VALUES(updated_at)";
            jdbcTemplate.update(upsertContactSql, customerName, phoneNumber, companyId, now);

            Long contactRowId = jdbcTemplate.queryForObject(
                    "SELECT id FROM contacts WHERE phone_number = ? AND company_id = ? LIMIT 1",
                    Long.class, phoneNumber, companyId
            );

            String insertMsgSql = "INSERT INTO messages (contact_id, sender, text_content, timestamp, is_read) VALUES (?, 'CUSTOMER', ?, ?, false)";
            jdbcTemplate.update(insertMsgSql, contactRowId, messageText, now);

            return ResponseEntity.ok(Map.of("status", "SUCCESS", "message", "INBOUND_PROCESSED"));
        } catch (Exception e) {
            e.printStackTrace();
            return ResponseEntity.status(500).body("Error processing custom incoming hook layers: " + e.getMessage());
        }
    }

    /**
     * 📥 AGENT MANUAL REPLY ACTION
     * 🔥 DISPATCHES ATOMIC LIVE WHATSAPP MESSAGE DIRECTLY TO THE RECIPIENT PHONE CELL!
     */
    @PostMapping("/reply/{contactId}")
    public ResponseEntity<?> sendAgentReply(
            @PathVariable Long contactId,
            @RequestBody Map<String, String> payload,
            @RequestHeader("X-Company-Id") Long companyId) {
        checkAndCreateIsReadColumn();
        try {
            String messageText = payload.get("message");
            LocalDateTime now = LocalDateTime.now();

            // Fetch recipient target phone details straight from contact ID reference row block
            Map<String, Object> targetContact = jdbcTemplate.queryForMap("SELECT phone_number FROM contacts WHERE id = ? LIMIT 1", contactId);
            String recipientPhone = (String) targetContact.get("phone_number");

            // 1. Log response inside database memory tables layout structures
            String insertMsgSql = "INSERT INTO messages (contact_id, sender, text_content, timestamp, is_read) VALUES (?, 'AGENT', ?, ?, true)";
            jdbcTemplate.update(insertMsgSql, contactId, messageText, now);

            jdbcTemplate.update("UPDATE contacts SET updated_at = ?, chat_status = 'OPEN' WHERE id = ? AND company_id = ?", now, contactId, companyId);

            String incrementQuotaSql = "UPDATE companies SET total_contacts_created = total_contacts_created + 1 WHERE id = ?";
            jdbcTemplate.update(incrementQuotaSql, companyId);

            // 2. 🔥 LIVE HIT TRIPPED: Sends message directly out via real-time satellite endpoints
            dispatchRealWhatsAppMessage(recipientPhone, messageText);

            return ResponseEntity.ok("MESSAGE_TRANSMITTED_AND_COUNTER_LOCKED");
        } catch (Exception e) {
            e.printStackTrace();
            return ResponseEntity.badRequest().body("Failed to commit agent transaction metrics");
        }
    }

    @DeleteMapping("/{contactId}")
    public ResponseEntity<?> clearChatThreadLogs(
            @PathVariable Long contactId,
            @RequestHeader("X-Company-Id") Long companyId) {
        try {
            jdbcTemplate.update("DELETE FROM messages WHERE contact_id = ?", contactId);
            jdbcTemplate.update("DELETE FROM contacts WHERE id = ? AND company_id = ?", contactId, companyId);
            return ResponseEntity.ok("CONVERSATION_CLEARED");
        } catch (Exception e) {
            return ResponseEntity.badRequest().body("Exception executing data lifecycle purge operations");
        }
    }

    /**
     * 🚀 BULK BROADCAST CAMPAIGN TRANSMITTER HANDLER
     * 🔥 DISPATCHES DYNAMIC CONTEXT MESSAGES VIA BATCH EXECUTION IN REAL-TIME!
     */
    @PostMapping("/broadcast")
    public ResponseEntity<?> triggerBulkBroadcastCampaign(
            @RequestBody Map<String, Object> payload,
            @RequestHeader("X-Company-Id") Long companyId) {
        checkAndCreateIsReadColumn();
        try {
            List<Map<String, String>> contactsList = (List<Map<String, String>>) payload.get("contacts");
            String messageTemplate = (String) payload.get("messageTemplate");

            if (contactsList == null || contactsList.isEmpty() || messageTemplate == null) {
                return ResponseEntity.badRequest().body("Payload data matrices cannot be blank.");
            }

            LocalDateTime now = LocalDateTime.now();
            int totalMessagesSentCount = contactsList.size();

            for (Map<String, String> contact : contactsList) {
                String clientName = contact.get("name");
                String phoneNumber = contact.get("phone");
                String finalCustomizedText = messageTemplate.replace("{{name}}", clientName);

                String upsertContactSql = "INSERT INTO contacts (name, phone_number, chat_status, company_id, updated_at) " +
                        "VALUES (?, ?, 'OPEN', ?, ?) " +
                        "ON DUPLICATE KEY UPDATE chat_status = 'OPEN', name = VALUES(name), updated_at = VALUES(updated_at)";
                jdbcTemplate.update(upsertContactSql, clientName, phoneNumber, companyId, now);

                Long contactRowId = jdbcTemplate.queryForObject(
                        "SELECT id FROM contacts WHERE phone_number = ? AND company_id = ? LIMIT 1",
                        Long.class, phoneNumber, companyId
                );

                if (contactRowId != null) {
                    String insertMsgSql = "INSERT INTO messages (contact_id, sender, text_content, timestamp, is_read) VALUES (?, 'AGENT', ?, ?, true)";
                    jdbcTemplate.update(insertMsgSql, contactRowId, finalCustomizedText, now);
                }

                // 🔥 LIVE HIT TRIPPED: Automatically schedules out broadcast text inside loop thread streams
                dispatchRealWhatsAppMessage(phoneNumber, finalCustomizedText);
            }

            String updateCompanyQuotaSql = "UPDATE companies SET total_contacts_created = total_contacts_created + ? WHERE id = ?";
            jdbcTemplate.update(updateCompanyQuotaSql, totalMessagesSentCount, companyId);

            return ResponseEntity.ok("BULK_CAMPAIGN_DISPATCHED_AND_QUOTA_LOCKED");
        } catch (Exception e) {
            e.printStackTrace();
            return ResponseEntity.status(500).body("Exception processing campaign loop streams: " + e.getMessage());
        }
    }
}