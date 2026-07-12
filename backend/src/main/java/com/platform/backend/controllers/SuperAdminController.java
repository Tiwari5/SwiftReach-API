package com.platform.backend.controllers;

import com.platform.backend.models.Company;
import com.platform.backend.models.User;
import com.platform.backend.repositories.CompanyRepository;
import com.platform.backend.repositories.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Random;

@RestController
@RequestMapping("/api/admin")
@CrossOrigin(origins = "*")
public class SuperAdminController {

    @Autowired
    private CompanyRepository companyRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private JdbcTemplate jdbcTemplate;

    /**
     * 📊 1. DYNAMIC SEARCH & FETCH ALL TENANTS ENDPOINT
     */
    @GetMapping("/companies")
    public ResponseEntity<?> getAllCompanies(@RequestParam(value = "search", defaultValue = "") String search) {
        try {
            String sql = "SELECT id, company_name, plan_type, max_contacts, total_contacts_created, expiry_date, admin_email AS admin_email_or_phone FROM companies WHERE company_name LIKE ?";
            List<Map<String, Object>> result = jdbcTemplate.queryForList(sql, "%" + search + "%");
            return ResponseEntity.ok(result);
        } catch (Exception e) {
            e.printStackTrace();
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body("Database matrix parsing failure logs");
        }
    }

    /**
     * ➕ 2. AUTOMATED B2B CLIENT TENANT PROVISIONING ENDPOINT WITH SELECTED PLAN
     */
    @PostMapping("/add-client")
    public ResponseEntity<?> addClient(@RequestBody Map<String, Object> payload) {
        try {
            String companyName = (String) payload.get("companyName");
            String clientName = (String) payload.get("clientName");
            String email = (String) payload.get("email");
            String whatsappNo = (String) payload.get("whatsappNo");

            // 🔥 FIX: Pulling assigned plan parameters dynamically from frontend dropdown payload
            String planType = payload.get("planType") != null ? (String) payload.get("planType") : "GROWTH";
            int maxContacts = payload.get("maxContacts") != null ? (int) payload.get("maxContacts") : 200;

            if (companyName == null || companyName.trim().isEmpty() ||
                    email == null || email.trim().isEmpty() ||
                    whatsappNo == null || whatsappNo.trim().isEmpty()) {
                return new ResponseEntity<>("Required parameters are missing!", HttpStatus.BAD_REQUEST);
            }

            String generatedUsername = companyName.toLowerCase().replaceAll("\\s+", "") + "_admin";
            String generatedPassword = "WP_" + (100000 + new Random().nextInt(900000));

            LocalDateTime now = LocalDateTime.now();
            LocalDateTime oneYearLater = now.plusYears(1);

            // 🔥 FIX: Plan type and max contacts are bound directly from the dynamic variables instead of hardcoded strings
            String insertCompanySql = "INSERT INTO companies (company_name, admin_email, password_hash, plan_type, max_contacts, total_contacts_created, plan_start_date, plan_end_date, expiry_date, is_active) VALUES (?, ?, ?, ?, ?, 0, ?, ?, ?, true)";
            jdbcTemplate.update(insertCompanySql, companyName.trim(), email.trim(), generatedPassword, planType, maxContacts, now, oneYearLater, oneYearLater);

            Long generatedCompanyId = jdbcTemplate.queryForObject("SELECT LAST_INSERT_ID()", Long.class);

            String insertUserSql = "INSERT INTO users (username, password, role, email, company_id, created_at) VALUES (?, ?, 'ROLE_CLIENT', ?, ?, ?)";
            jdbcTemplate.update(insertUserSql, generatedUsername, generatedPassword, email.trim(), generatedCompanyId, now);

            Map<String, String> credentialsResponse = new HashMap<>();
            credentialsResponse.put("username", generatedUsername);
            credentialsResponse.put("password", generatedPassword);
            credentialsResponse.put("companyId", generatedCompanyId.toString());

            System.out.println("🎉 Provisioned client: " + generatedUsername + " with Plan: " + planType + " (" + maxContacts + " msgs)");
            return new ResponseEntity<>(credentialsResponse, HttpStatus.CREATED);

        } catch (Exception e) {
            e.printStackTrace();
            return new ResponseEntity<>("Backend Storage Core Error Exception: " + e.getMessage(), HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }
}