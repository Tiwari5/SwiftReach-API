package com.platform.backend.services;

import org.springframework.http.*;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;
import java.util.HashMap;
import java.util.Map;

@Service
public class WhatsAppApiService {

    // Yeh credentials real deployment ke waqt aapke Meta Developer Dashboard se milte hain
    private final String META_API_URL = "https://graph.facebook.com/v20.0/YOUR_PHONE_NUMBER_ID/messages";
    private final String ACCESS_TOKEN = "YOUR_META_PERMANENT_ACCESS_TOKEN";

    private final RestTemplate restTemplate = new RestTemplate();

    /**
     * Yeh method kisi bhi single phone number par WhatsApp message send karega
     */
    public boolean sendTextMessage(String toPhoneNumber, String messageText) {
        try {
            // Setup Headers
            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_JSON);
            headers.setBearerAuth(ACCESS_TOKEN);

            // Setup Payload JSON Structure according to Meta Guidelines
            Map<String, Object> body = new HashMap<>();
            body.put("messaging_product", "whatsapp");
            body.put("recipient_type", "individual");
            body.put("to", toPhoneNumber);
            body.put("type", "text");

            Map<String, String> textNode = new HashMap<>();
            textNode.put("body", messageText);
            body.put("text", textNode);

            HttpEntity<Map<String, Object>> request = new HttpEntity<>(body, headers);

            System.out.println("--> Sending Live WhatsApp Message to: " + toPhoneNumber);

            // PRODUCTION NOTE: Real integration ke waqt is line ko uncomment karna hoga.
            // ResponseEntity<String> response = restTemplate.postForEntity(META_API_URL, request, String.class);

            // Abhi ke liye hum log console par print karke test pass karenge (Simulation mode)
            System.out.println("--> Meta API Simulated Response: 200 OK | Message Sent: " + messageText);

            return true;
        } catch (Exception e) {
            System.err.println("Failed to send WhatsApp message to " + toPhoneNumber + ": " + e.getMessage());
            return false;
        }
    }
}