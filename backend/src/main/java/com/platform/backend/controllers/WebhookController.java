package com.platform.backend.controller;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.*;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/webhook")
@CrossOrigin(origins = "*")
public class WebhookController {

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @PostMapping
    public ResponseEntity<?> handleIncomingWhatsAppWebhook(@RequestBody String payloadBody) {
        try {
            ObjectMapper mapper = new ObjectMapper();
            JsonNode rootNode = mapper.readTree(payloadBody);

            // 🚀 STEP 1: Parse Company ID from JSON payload
            Long targetCompanyId = null;
            if (rootNode.has("company_id")) {
                targetCompanyId = rootNode.get("company_id").asLong();
            }

            if (targetCompanyId == null) {
                System.out.println("❌ Webhook Dropped: 'company_id' key missing.");
                return new ResponseEntity<>("MISSING_COMPANY_ID", HttpStatus.BAD_REQUEST);
            }

            JsonNode entryNode = rootNode.get("entry");
            if (entryNode != null && entryNode.isArray() && entryNode.has(0)) {
                JsonNode changesNode = entryNode.get(0).get("changes");
                if (changesNode != null && changesNode.isArray() && changesNode.has(0)) {
                    JsonNode valueNode = changesNode.get(0).get("value");

                    if (valueNode != null && valueNode.has("messages") && valueNode.has("contacts")) {
                        String customerPhone = valueNode.get("messages").get(0).get("from").asText();
                        String messageText = valueNode.get("messages").get(0).get("text").get("body").asText();
                        String customerName = valueNode.get("contacts").get(0).get("profile").get("name").asText();

                        System.out.println("========== 🟢 WEBHOOK NATIVE ROUTING ==========");
                        System.out.println("Company ID: " + targetCompanyId);
                        System.out.println("Customer: " + customerName + " (" + customerPhone + ")");
                        System.out.println("Message text: " + messageText);

                        // 🚀 STEP 2: Duplicate check unique phone key directly
                        String checkContactSql = "SELECT id FROM contacts WHERE phone_number = ? LIMIT 1";
                        List<Map<String, Object>> existingContacts = jdbcTemplate.queryForList(checkContactSql, customerPhone);

                        Long contactId = null;

                        if (existingContacts.isEmpty()) {
                            // Fresh client registration row insert
                            String insertContactSql = "INSERT INTO contacts (name, phone_number, company_id, chat_status, updated_at) VALUES (?, ?, ?, 'OPEN', ?)";
                            jdbcTemplate.update(insertContactSql, customerName, customerPhone, targetCompanyId, LocalDateTime.now());

                            contactId = jdbcTemplate.queryForObject("SELECT LAST_INSERT_ID()", Long.class);
                        } else {
                            // Phone number mil gaya -> Extract map key safely without fancy methods
                            Map<String, Object> row = existingContacts.get(0);

                            // Try lowercase 'id', uppercase 'ID', or take first fallback value
                            if (row.containsKey("id")) {
                                contactId = ((Number) row.get("id")).longValue();
                            } else if (row.containsKey("ID")) {
                                contactId = ((Number) row.get("ID")).longValue();
                            } else {
                                contactId = ((Number) row.values().iterator().next()).longValue();
                            }

                            // Dynamic update statement
                            String updateContactSql = "UPDATE contacts SET updated_at = ?, company_id = ? WHERE id = ?";
                            jdbcTemplate.update(updateContactSql, LocalDateTime.now(), targetCompanyId, contactId);
                        }

                        // 🚀 STEP 3: Insert message tracking metrics inside database
                        String insertMessageSql = "INSERT INTO messages (contact_id, sender, text_content, timestamp) VALUES (?, 'CUSTOMER', ?, ?)";
                        jdbcTemplate.update(insertMessageSql, contactId, messageText, LocalDateTime.now());

                        System.out.println("🎉 Persistence layers committed successfully with native fallback checks!");
                    }
                }
            }

            return new ResponseEntity<>("EVENT_RECEIVED", HttpStatus.OK);

        } catch (Exception e) {
            System.err.println("Webhook Native Engine Error: " + e.getMessage());
            e.printStackTrace();
            return new ResponseEntity<>("PARSING_ERROR", HttpStatus.BAD_REQUEST);
        }
    }
}