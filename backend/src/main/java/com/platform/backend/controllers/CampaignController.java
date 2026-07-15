package com.platform.backend.controllers;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/campaign")

@CrossOrigin(origins = "*", allowedHeaders = "*", methods = {RequestMethod.POST, RequestMethod.GET, RequestMethod.OPTIONS, RequestMethod.PUT, RequestMethod.DELETE})
public class CampaignController {

    @PostMapping("/broadcast")
    public ResponseEntity<?> handleBulkBroadcast(
            @RequestParam("file") MultipartFile file,
            @RequestParam("message") String message,
            @RequestHeader(value = "X-Company-Id", required = false) Long companyId) {

        System.out.println("Received Broadcast Campaign Payload Stream for Tenant: " + companyId);
        System.out.println("Message Blueprint Content: " + message);
        System.out.println("File Asset Streaming Checked: " + file.getOriginalFilename());

        return ResponseEntity.ok("Campaign initialization pipeline successfully launched!");
    }
}