# AI-Driven Test Platform - Backend

This is the backend server for the AI-Driven Test Platform, a RESTful API built with Node.js, Express, and MongoDB. It provides services for user authentication, group management, quiz generation via OpenAI, and performance tracking.

## Purpose

The purpose of this backend is to provide a robust, secure, and scalable API that powers the AI-Driven Test Platform. It handles the business logic for digitizing assessments, managing educational hierarchies (groups/classes), and interfacing with Large Language Models (LLMs) to automate the creation of educational content.

## Endpoints

The API is organized into several key modules:

### **Group Management**

- `GET /api/groups` - List all groups the authenticated user is involved in.
- `GET /api/groups/:groupId` - Get detailed information about a specific group.
- `POST /api/groups` - Create a new student/class group.
- `PUT /api/groups/:groupId` - Update group metadata.
- `DELETE /api/groups/:groupId` - Delete a group.

### **Group Membership & Roles**

- `POST /api/groups/:groupId/members` - Add a member to a group.
- `DELETE /api/groups/:groupId/members/:userId` - Remove a member from a group.
- `POST /api/groups/:groupId/admins` - Promote a user to group admin.

### **AI & Quiz Services**

- `POST /api/quizzes/generate` - Trigger OpenAI to generate a quiz based on a topic.
- `GET /api/quizzes` - Retrieve quizzes available to the user.
- `POST /api/attempts` - Submit a student's quiz attempt for grading.

## Architecture

The server follows a **Layered Architecture** pattern:

1.  **Routes Layer**: Defines the API endpoints and maps them to specific controller functions.
2.  **Controller Layer**: Handles the request/response logic, validates input, and calls the necessary services.
3.  **Service Layer**: Contains the core business logic, including complex OpenAI prompt engineering and data processing.
4.  **Data Access Layer (Models)**: Uses Mongoose schemas to interact with MongoDB, ensuring data integrity and structure.

## Dependencies

- **express**: Core web framework.
- **mongoose**: ODM for MongoDB interaction.- **openai**: SDK for AI quiz generation.
- **express-async-handler**: Utility for cleaner async error catching.
- **morgan**: HTTP request logging for development.
- **jsonwebtoken**: For secure user authentication.
- **dotenv**: For environment variable management.

## Installation & Setup

1. **Clone the repository**

   ```bash
   git clone <repository-url>
   cd server-claytonma-a02
   ```

2. **Install dependencies**

   ```bash
   npm install
   ```

3. **Environment Variables**
   Create a `.env` file in the root directory:

   ```env
   PORT=5000
   MONGODB_URI=your_mongodb_connection_string
   OPENAI_API_KEY=your_openai_api_key
   JWT_SECRET=your_secret_key
   ```

4. **Run the server**

   ```bash
   # Development mode (with nodemon)
   npm run dev

   # Production mode
   npm start
   ```

## Features

- **Automated Quiz Generation**: Leverages OpenAI to create assessments from text or topics.
- **Role-Based Access Control**: Secure management of students, teachers, and admins.
- **Group Hierarchy**: Organize users into classes or study groups with specific permissions.
- **Real-time Grading**: Instant feedback on quiz attempts and performance tracking.
- **Scalable Architecture**: Decoupled layers for easy maintenance and testing.

## Contribution Guidelines

1. **JSDoc**: All controllers and services must be documented using JSDoc.
2. **Error Handling**: Use the `express-async-handler` wrapper for all async route handlers.
3. **Branching**: Create a feature branch (`feature/feature-name`) before submitting a Pull Request.

## Issue Reporting

Please use the GitHub Issue Tracker to report bugs. Include the endpoint, the request body used, and the error message received.
