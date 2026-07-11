SwiftReach-API 

Multi-Tenant WhatsApp Customer Engagement Platform & Bulk Broadcast Engine.

SwiftReach-API is a full-stack web platform that enables businesses to communicate with their customers via WhatsApp in real-time. It features a single centralized dashboard (Team Inbox) where agents can manage and reply to customer conversations, as well as a powerful marketing campaign engine to send personalized bulk messages to thousands of customers with a single click.

Tech Stack (Technologies Used)
- Backend: Java 21, Spring Boot, Spring JDBC Template, MySQL Database.
- Frontend: React.js, Tailwind CSS, Vite, Axios.
- API Gateway: Twilio WhatsApp Business API.

Project Structure (Folder Layout)

swiftreach-api/
│
├── backend/          # Spring Boot Application (Java 21 Backend Code)
├── frontend/         # React Web UI (Vite + Tailwind Frontend Code)
├── schema.sql        # Database initialization script containing table schemas
└── README.md         # This Instruction Manual (The file you are currently reading)

How to Run Locally (Step-by-Step Setup Guide)

Follow these 4 simple steps to configure and run the project on your local machine:

Step 1: Database Setup (MySQL)

Open MySQL Workbench or your preferred MySQL client on your computer.
Open the schema.sql file located in the root folder and copy its contents.
Paste the script into a new query window in MySQL Workbench and click Execute. This will automatically create the whatsapp_platform database along with all the required tables.

Step 2: Environment Variables Setup (IntelliJ IDEA)

Since production passwords and API tokens are hidden from the codebase for security, you must configure them inside IntelliJ IDEA as environment variables:
Open the backend project in IntelliJ IDEA. Ensure your Project SDK is set to Java 21.
Click the dropdown menu at the top next to the green Run (Play) button and select Edit Configurations.
In the Environment Variables field, paste your actual system credentials directly without any quotes (""), using semicolons to separate them:

Plaintext
DB_PASSWORD=your_mysql_password;TWILIO_SID=your_twilio_account_sid;TWILIO_TOKEN=your_twilio_auth_token
Click Apply and then OK.

Step 3: Run the Backend (Spring Boot)

In your project tree, locate the BackendApplication.java file.
Right-click on it and click Run.
Your Java 21 backend application will automatically start up on Port 8081.

Step 4: Run the Frontend (React)

Open a new Terminal or Command Prompt (CMD) window and navigate into the frontend directory:

Bash
cd frontend
Install the necessary project node dependencies:

Bash
npm install
Boot up the local web development server:

Bash
npm run dev
                            
Open your browser and navigate to http://localhost:5173 to access the application dashboard.
