# AI-Driven Quiz Platform - Backend

This is the backend server for the AI-Driven Quiz Platform developed by Clayton Ma, a RESTful API built with Node.js, Express, and MongoDB. It provides services for user authentication, group management, question generation via Gemini, and real-time grading.

## Purpose

The purpose of this backend is to provide a robust, secure, and scalable API that powers the AI-Driven Quiz Platform. It handles the business logic for digitizing assessments, managing group hierarchies, and interfacing with Large Language Models (LLMs) to automate the creation of educational content.

## Endpoints

The API is organized into several key modules:

### Auth Endpoints

**Base:** `/api/auth`

- `POST /login`: User login and JWT issuance.
- `POST /register`: New user registration.

### User Endpoints

**Base:** `/api/user` (Requires Auth)

- `GET /`: Retrieve current user profile details.
- `PUT /`: Update user profile (first name and last name).

### Group Endpoints

**Base:** `/api/group` (Requires Auth)

- `GET /`: List groups with pagination, search, and sorting.
- `POST /`: Create a new organizational group.
- `GET /:id`: Get specific group details and membership.
- `PUT /:id`: Update group metadata.
- `DELETE /:id`: Remove a group.

### Quiz Endpoints

**Base:** `/api/quiz` (Requires Auth)

- `GET /`: List all available quizzes with pagination.
- `POST /`: Create a new quiz.
- `GET /:id`: Get a specific quiz (student view).
- `PUT /:id`: Update quiz questions or settings.
- `DELETE /:id`: Remove a quiz.
- `GET /metadata/:id`: Retrieve quiz info (title, description) without question data.
- `GET /:id/edit`: Retrieve quiz including answer keys (Owner/Admin only).
- `PUT /:id/publish`: Toggle the publication status of a quiz.
- `PUT /:id/toggle-release-results`: Toggle the show instant results status of a quiz. (for change after the quiz is published)

### Past-paper Endpoints

**Base:** `/api/pastpaper` (public; admin actions need an admin token). See `docs/PASTPAPERS.md`.

- `GET /meta`: Topics and papers with question / practice-ready counts.
- `GET /questions`: Filter by `exam`, `paper`, `type` (MC,SQ,LQ), `topic`, `yearFrom`, `yearTo`, `ready=1`.
- `GET /questions/:id`: One question (template only when approved, unless admin).
- `GET /practice`: Random practice set (`count`, same filters).
- `GET|PUT /questions/:id/image`: Original scan (admin).
- `PUT /questions/:id`: Save template / status / topics (admin).
- `POST /questions/:id/draft`: AI-draft a template from the scan (admin).

### Attempt Endpoints

**Base:** `/api/attempt` (Requires Auth)

- `GET /quiz/:id`: List all attempts for a specific quiz of the current user.
- `POST /quiz/:id`: Initialize a new quiz attempt.
- `GET /:attemptId`: Get detailed results/status of a specific attempt.
- `PUT /:attemptId`: Submit answers or update progress for an ongoing attempt.
- `DELETE /:attemptId`: Remove an attempt record.

### AI Endpoints

**Base:** `/api/ai` (Requires Auth)

- `POST /`: Generate structured quiz questions using the Gemini model.

## Features

- _Authentication & Security_
  - JWT-based authentication
  - Middleware-protected routes
  - Role-based access control (where applicable)
  - Secure password hashing using bcrypt
- _Validation Layer_
  - Input validation using `express-validator`
  - Centralized validation error handling
  - Request sanitization to prevent injection attacks
- _Pagination, Search & Sorting_
  - Implemented across:
    - Groups
    - Quizzes
    - Attempts
  - Supports:
    - Page-based pagination
    - Text search queries
    - Sort by fields (e.g., date, name, status)
- _AI Integration (Gemini)_
  - Uses Google Gemini API for quiz generation
  - Structured prompt engineering to ensure:
  - Safe outputs
  - Schema-compliant JSON responses
  - Reduced hallucination risk
  - Input constraints to prevent prompt injection
  - Fail-safe validation for AI responses
- _Middleware Architecture_
  - Authentication middleware (JWT verification)
  - Authorization middleware (resource-level access control)
  - Async error handling using `express-async-handler`
  - Early request rejection for invalid/unauthorized access
- _Scalability Features_
  - Layered architecture (Controller / Service / Model separation)
  - Stateless API design
  - Pagination-ready endpoints for large datasets
  - Modular route structure for easy expansion

## Dependencies

- **express**: Core web framework.
- **mongoose**: ODM for MongoDB interaction.
- **@google/genai**: Google's SDK for Gemini AI integration.
- **jsonwebtoken**: Secure token-based authentication.
- **express-validator**: Schema-based request validation.
- **mongoose-paginate-v2**: Pagination plugin for Mongoose.
- **bcrypt**: Password encryption.
- **express-async-handler**: Async error handling wrapper.
- **morgan**: HTTP request logging.
- **cors**: Cross-Origin Resource Sharing support.
- **dotenv**: Environment variable management.

## Installation & Setup

1.  **Clone the repository**

    ```bash
    git clone <repository-url>
    cd server
    ```

2.  **Install dependencies**

    ```bash
    npm install
    ```

3.  **Environment Variables**
    Create a `.env` file in the root directory:

    ```env
    PORT=port_of_your_choice
    MONGODB_URI=your_mongodb_connection_string
    GEMINI_API_KEY=your_gemini_api_key
    JWT_SECRET=your_secret_key
    ```

4.  **Run the server**

    ```bash
    npm start
    ```

## Architecture

The server follows a **Layered Architecture** pattern:

1.  **Routes Layer**: Defines API endpoints and attaches specific middleware and controller functions.
2.  **Controller Layer**: Handles core business logic, request/response cycles, orchestrates data flow, and manages HTTP-specific logic .
3.  **Service Layer**: Encapsulates external integrations (e.g., Gemini API, grading logic).
4.  **Data Access Layer (Models)**: Mongoose schemas that define the data structure and enforce integrity within MongoDB.

## How to Contribute

To maintain code quality, please adhere to the following:

1.  **JSDoc**: All controllers, services, and middleware functions must be documented using JSDoc syntax.
2.  **Error Handling**: Do not use manual try-catch blocks in controllers; wrap async handlers in `express-async-handler`.
3.  **Branching**: Submit all changes via Pull Request from a `feature/feature-name` or `bugfix/issue-name` branch.
4.  **Validation**: Ensure any new endpoints include an `express-validator` schema.

## Issue Reporting

Please use the [GitHub Issue Tracker](link-to-your-repo/issues) to report bugs. To ensure a fast resolution, please include:

- The affected endpoint.
- The request body/payload used.
- The specific error message or status code received.
