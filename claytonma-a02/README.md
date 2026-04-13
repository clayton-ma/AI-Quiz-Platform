# The purpose of the application

The AI-Driven Test Platform is a comprehensive assessment tool designed for both educators and students. It enables teachers to easily digitize existing assessment materials, manually create tests, or leverage AI to generate topic-based quizzes automatically. Features include targeted distribution through student groups, performance analytics, and offline exercise exports. Students can manage their workload, track academic growth, and use AI tools to generate self-study practice quizzes.

# Endpoints

The platform provides a RESTful API to manage the backend services. Key endpoints include:

**Group Management**

- `GET /api/groups` - List all groups the authenticated user is involved in.
- `GET /api/groups/:groupId` - Get detailed information about a specific group.
- `POST /api/groups` - Create a new student/class group.
- `PUT /api/groups/:groupId` - Update group metadata and associations.
- `DELETE /api/groups/:groupId` - Delete a group.

**Group Membership & Roles**

- `POST /api/groups/:groupId/members` - Add a member to a group.
- `DELETE /api/groups/:groupId/members/:userId` - Remove a member from a group.
- `POST /api/groups/:groupId/admins` - Promote a user to group admin.
- `DELETE /api/groups/:groupId/admins/:userId` - Demote/Remove a group admin.

**AI Features**

- _(Service)_ `generateAndSaveQuiz` - Dynamically generate a quiz with distractors and correct answers using OpenAI.

# Applications architecture

The application follows a standard Client-Server architecture:

- **Frontend:** Built with React and Vite, utilizing a modular, component-based structure (separated into `src/components`, `src/features`, and `src/pages`) and custom hooks for business logic.
- **Backend:** A Node.js and Express.js REST API providing secure access to application data and services.
- **Database:** MongoDB acts as the primary data store, using Mongoose ODM for structured schemas (Users, Groups, Quizzes, Questions, Attempts).
- **External Integrations:** Integrates with the OpenAI API (`gpt-4o`) for automated content and question generation.

# Dependencies

**Backend:**

- `express`: Web framework for handling routing and HTTP requests.
- `mongoose`: MongoDB object modeling and schema validation.
- `openai`: Official SDK for interacting with OpenAI's API.
- `express-async-handler`: Middleware for handling exceptions in async Express routes.
- `morgan`: HTTP request logger.

**Frontend:**

- `react` & `react-dom`: Core UI libraries.
- `vite`: Fast frontend build tool.

**Installation:**

1. Run `npm install` in both the server and client directories.
2. Set up your `.env` file with necessary variables (e.g., `MONGODB_URI`, `OPENAI_API_KEY`, `EXPRESS_PORT`).
3. Start the application using `npm run dev` (frontend) and `npm start` / `node server.js` (backend).

# How to contribute

1. Fork the repository and create a new feature branch (`git checkout -b feature/my-feature`).
2. Ensure your code follows the existing style and utilizes JSDoc for backend documentation.
3. Commit your changes and open a Pull Request detailing the updates.

# Report an issue

Issues can be reported using the GitHub Issue Tracker. Please include steps to reproduce the bug, expected behavior, and any relevant console logs or screenshots.

# Use JSDoc as documentation

All major backend functions, models, and controllers are documented using JSDoc. This ensures consistency and makes it easier for new contributors to understand the codebase. Please maintain this standard in future commits.

# Use of AI

- documentation
- Scaffolded application architecture and Mongoose schemas.
- Generation of quizzes and distractor answers within the application.

# User Stories

# Project: AI-Driven Test Platform - User Stories

# Project: AI-Driven Test Platform - User Stories

## 1. Teacher Requirements

### **US.1: Question Creation & Bulk Import**

**As a** teacher,  
**I want to** manually input questions or upload a CSV file,  
**so that** I can digitize my existing assessment materials and maintain control over content.

- **Acceptance Criteria:**
  - Support for Multiple Choice (MCQ) and True/False formats.
  - Ability to download a CSV template for importing question.
  - Validation report to highlight errors in CSV formatting before final import.

---

### **US.2: AI-Assisted Generation**

**As a** teacher,  
**I want to** generate questions using AI by providing a topic or source text,  
**so that** I can quickly build comprehensive assessments with minimal effort.

- **Acceptance Criteria:**
  - Input fields for "Topic," "Keywords," or "Source Content" (copy-paste text).
  - Settings to define difficulty level and number of questions.
  - AI must automatically designate the correct answer and provide distractors.

---

### **US.3: AI Content Review & Management**

**As a** teacher,  
**I want to** review, edit, or delete AI-generated questions,  
**so that** I can ensure the pedagogical accuracy and quality of the test.

- **Acceptance Criteria:**
  - A "Draft/Review" queue for all AI-generated content.
  - Inline editing capabilities for question stems and answer choices.
  - A "Regenerate" button to swap out specific questions that don't meet standards.

---

### **US.4: Targeted Distribution**

**As a** teacher,  
**I want to** publish quizzes to specific students or predefined groups,  
**so that** I can manage differentiated learning and specific class schedules.

- **Acceptance Criteria:**
  - Searchable student directory and group management (e.g., "Class 10A").
  - Scheduling features for "Start Date/Time" and "Deadline."
  - Toggle to allow/hide instant results and correct answers after submission.

---

### **US.5: Performance Analytics & Result Export**

**As a** teacher,  
**I want to** view and download student results for a test,  
**so that** I can keep offline records and perform deeper analysis in external tools.

- **Acceptance Criteria:**
  - Dashboard showing class average, highest/lowest scores, and completion rates.
  - "Download Results" button with support for CSV or Excel formats.
  - Detailed view of individual student attempts and specific answers.

---

### **US.6: Offline Exercise Export**

**As a** teacher,  
**I want to** download the quiz/exercise as a PDF or Word document,  
**so that** I can provide printed versions for students without internet access or for physical classroom use.

- **Acceptance Criteria:**
  - Export button available on the Quiz Preview/Management page.
  - Choice of "Student Version" (questions only) or "Teacher Version" (includes answer key).
  - Professional formatting suitable for printing (A4/Letter size).

---

## 2. Student Requirements

### **US.7: Student Dashboard**

**As a** student,  
**I want to** see a list of assigned tests and my past scores,  
**so that** I can manage my workload and monitor my academic growth.

- **Acceptance Criteria:**
  - Clear categorization of "Upcoming," "In-Progress," and "Completed" tests.
  - Visual indicators for approaching deadlines.
  - Access to a "Result History" tab.

---

### **US.8: AI Self-Study Tools**

**As a** student,  
**I want to** generate my own practice quizzes using AI,  
**so that** I can test my knowledge independently based on my study notes.

- **Acceptance Criteria:**
  - Private "Practice Mode" where results are not shared with teachers.
  - Ability to save self-generated quizzes to a personal library.

---

### **US.9: Accuracy Feedback (The "Guardrail")**

**As a** student,  
**I want to** flag a question if I suspect the AI-generated answer is incorrect,  
**so that** the teacher can review the error and maintain platform integrity.

- **Acceptance Criteria:**
  - A "Flag for Review" button present on every question during/after the test.
  - A mandatory comment box for students to explain the perceived error.
  - Instant notification/badge for the teacher when a question is flagged.

---

## 3. General Platform Experience

### **US.10: Test Execution Interface**

**As a** user (Teacher or Student),  
**I want to** complete a test in a distraction-free environment,  
**so that** I can focus entirely on the assessment.

- **Acceptance Criteria:**
  - Auto-save functionality to prevent data loss on connection drops.
  - Fullscreen mode and a visible "Time Remaining" countdown.
  - Submission confirmation dialog to prevent accidental finishing.

---

# Database Schema Documentation

## Relationships Summary

- **Users ↔ Groups**: Many-to-Many (Join table: `User_Groups`)
- **Groups ↔ Quizzes**: Many-to-Many (Join table: `Group_Quizzes`)
- **Quiz → Question**: One-to-Many (A question belongs to one quiz)
- **Quiz ← Attempt**: One-to-Many (A quiz can have multiple user attempts)
- **Attempt ↔ Questions**: Many-to-Many (Join table: `Attempt_Answers` to store user responses)
- **Users → Attempt**: One-to-Many (A user can have multiple attempts)

---

## Table Definitions

### 1. Users

| Column | Type     | Description       |
| :----- | :------- | :---------------- |
| id     | UUID/Int | Primary Key       |
| name   | String   | User's full name  |
| email  | String   | Unique identifier |

### 2. Groups

| Column     | Type     | Description                 |
| :--------- | :------- | :-------------------------- |
| id         | UUID/Int | Primary Key                 |
| group_name | String   | Name of the class or cohort |

### 3. User_Groups (N:N Join)

| Column   | Type | Description           |
| :------- | :--- | :-------------------- |
| user_id  | FK   | References Users(id)  |
| group_id | FK   | References Groups(id) |

### 4. Quizzes

| Column      | Type     | Description             |
| :---------- | :------- | :---------------------- |
| id          | UUID/Int | Primary Key             |
| title       | String   | Quiz title              |
| description | Text     | Instructions or details |

### 5. Group_Quizzes (N:N Join)

| Column   | Type | Description            |
| :------- | :--- | :--------------------- |
| group_id | FK   | References Groups(id)  |
| quiz_id  | FK   | References Quizzes(id) |

### 6. Questions

| Column         | Type     | Description            |
| :------------- | :------- | :--------------------- |
| id             | UUID/Int | Primary Key            |
| quiz_id        | FK       | References Quizzes(id) |
| content        | Text     | The question text      |
| correct_answer | String   | The expected answer    |

### 7. Attempts

| Column       | Type     | Description             |
| :----------- | :------- | :---------------------- |
| id           | UUID/Int | Primary Key             |
| user_id      | FK       | References Users(id)    |
| quiz_id      | FK       | References Quizzes(id)  |
| started_at   | DateTime | Timestamp of start      |
| completed_at | DateTime | Timestamp of submission |
| score        | Float    | Calculated final score  |

### 8. Attempt_Answers (N:N Join + Data)

| Column        | Type    | Description                     |
| :------------ | :------ | :------------------------------ |
| attempt_id    | FK      | References Attempts(id)         |
| question_id   | FK      | References Questions(id)        |
| user_response | Text    | The answer provided by the user |
| is_correct    | Boolean | Result of the specific question |

src/
├── assets/ # Static files (images, svgs, fonts)
├── components/ # Shared/Global reusable components (Button, Input, Navbar)
│ ├── common/
│ └── layout/ # Layout wrappers (Header, Footer, Sidebar)
├── features/ # Domain-specific logic (The "Heart" of the app)
│ ├── auth/ # Login, Register, AuthContext
│ ├── dashboard/ # Components, hooks, and services specific to Dashboard
│ └── profile/
├── hooks/ # Global reusable custom hooks
├── pages/ # Route components (the "Views" or "Screens")
├── services/ # API calls and external SDK configurations (Axios/Firebase)
├── store/ # Global state management (Zustand, Redux, or Context)
├── utils/ # Helper functions (date formatting, validation)
├── App.jsx # Main app component & Route definitions
└── main.jsx # Vite entry point

# React + Vite

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the ESLint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and [`typescript-eslint`](https://typescript-eslint.io) in your project.
