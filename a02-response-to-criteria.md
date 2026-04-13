# a02-response-to-criteria.md

## Student Details

- **Name:** Clayton Ma
- **Student ID:** N12168998

---

# REST API (25 marks)

## Core Criteria

### Application Architecture (0.5 mark)

- **Description:**  
  Implemented a layered architecture with controllers, routes, models, and middleware inside `/src`, with `server.js` as the entry point.
- **Relevant Files:**
  - server/server.js
  - server/src/controllers/
  - server/src/routes/
  - server/src/models/
  - server/src/middleware/
  - server/README.md
- **Video Timestamp:**

---

### Data Model (4 marks)

- **Description:**  
  Implemented Mongoose schemas with relationships including:
  - [Entity A → Entity B] (one-to-many)
  - [Entity A ↔ Entity C] (many-to-many)
  - [Entity B → Entity C] (one-to-many)
- **Relevant Files:**
  - server/src/models/\*.js
- **Video Timestamp:**

---

### Data Interface (6 marks)

- **Description:**  
  Implemented RESTful CRUD endpoints (≥15 endpoints) across at least 3 entities using Express, with proper HTTP methods, status codes, and middleware.
- **Relevant Files:**
  - server/src/routes/\*.js
  - server/src/controllers/\*.js
  - server/API-collection.json
- **Video Timestamp:**

---

### Deployment to Web Server (2.5 marks)

- **Description:**  
  Deployed API to IFN666 server using Caddy reverse proxy configuration.
- **Relevant Files:**
  - Caddyfile
- **Video Timestamp:**

---

## Additional Criteria (SELECT ONLY FOUR)

### Authentication (3 marks)

- **Attempted:** YES / NO
- **Description:**  
  Implemented JWT-based authentication with register and login endpoints. Protected routes require valid tokens.
- **Relevant Files:**
  - server/src/controllers/authController.js
  - server/src/middleware/authMiddleware.js
- **Video Timestamp:**

---

### Input Validation (3 marks)

- **Attempted:** YES / NO
- **Description:**  
  Implemented validation for all endpoints using middleware (e.g., checking required fields, formats, and error handling).
- **Relevant Files:**
  - server/src/middleware/validationMiddleware.js
- **Video Timestamp:**

---

### Search and Sort (3 marks)

- **Attempted:** YES / NO
- **Description:**  
  Implemented filtering and sorting on GET endpoints using query parameters and MongoDB queries.
- **Relevant Files:**
  - server/src/controllers/\*.js
- **Video Timestamp:**

---

### Pagination (3 marks)

- **Attempted:** YES / NO
- **Description:**  
  Implemented server-side pagination with page navigation links provided in HTTP response headers.
- **Relevant Files:**
  - server/src/controllers/\*.js
- **Video Timestamp:**

---

### File Uploads (3 marks)

- **Attempted:** YES / NO
- **Description:**  
  Implemented file upload system using MinIO with metadata stored in MongoDB and user storage quota enforcement.
- **Relevant Files:**
  - server/src/controllers/uploadController.js
  - server/src/models/fileModel.js
- **Video Timestamp:**

---

### Third-Party APIs (3 marks)

- **Attempted:** YES / NO
- **Description:**  
  Integrated external API to enhance functionality, including error handling and rate-limit considerations.
- **Relevant Files:**
  - server/src/services/\*.js
- **Video Timestamp:**

---

### Advanced Middleware (3 marks)

- **Attempted:** YES / NO
- **Description:**  
  Implemented custom middleware for:
  - Authentication
  - Request validation
  - Error handling / logging
- **Relevant Files:**
  - server/src/middleware/\*.js
- **Video Timestamp:**

---

### Upon Request (3 marks)

- **Attempted:** YES / NO
- **Description:**
- **Relevant Files:**
- **Video Timestamp:**

---

# WEB CLIENT (25 marks)

## Core Criteria

### Application Architecture (1 mark)

- **Description:**  
  Structured React app using Vite with logical component separation and environment configuration.
- **Relevant Files:**
  - client/src/
  - client/package.json
  - client/vite.config.js
  - client/.env
- **Video Timestamp:**

---

### User Interface Design (3 marks)

- **Description:**  
  Designed intuitive UI using a framework (e.g., Mantine), considering accessibility and usability principles.
- **Relevant Files:**
  - client/src/components/
- **Video Timestamp:**

---

### React (5 marks)

- **Description:**  
  Built modular and reusable components, used `useState` and `useContext` for state management, and implemented routing with React Router.
- **Relevant Files:**
  - client/src/components/
  - client/src/context/
  - client/src/routes/
- **Video Timestamp:**

---

### API Integration (4 marks)

- **Description:**  
  Integrated REST API using fetch/axios to perform CRUD operations and display data dynamically.
- **Relevant Files:**
  - client/src/services/api.js
- **Video Timestamp:**

---

## Additional Criteria (SELECT ONLY FOUR)

### Authentication (3 marks)

- **Attempted:** YES / NO
- **Description:**  
  Implemented login/logout functionality and protected routes using JWT.
- **Relevant Files:**
  - client/src/context/AuthContext.jsx
- **Video Timestamp:**

---

### Input Validation (3 marks)

- **Attempted:** YES / NO
- **Description:**  
  Implemented client-side validation with clear error messages and user guidance.
- **Relevant Files:**
  - client/src/components/forms/
- **Video Timestamp:**

---

### Search and Sort (3 marks)

- **Attempted:** YES / NO
- **Description:**  
  Implemented search and sorting features on list views, integrated with API queries.
- **Relevant Files:**
  - client/src/pages/
- **Video Timestamp:**

---

### Pagination (3 marks)

- **Attempted:** YES / NO
- **Description:**  
  Implemented pagination UI integrated with server-side pagination.
- **Relevant Files:**
  - client/src/components/Pagination.jsx
- **Video Timestamp:**

---

### File Uploads (3 marks)

- **Attempted:** YES / NO
- **Description:**  
  Implemented file upload UI integrated with backend storage system.
- **Relevant Files:**
  - client/src/components/Upload.jsx
- **Video Timestamp:**

---

### Responsive Design (3 marks)

- **Attempted:** YES / NO
- **Description:**  
  Designed responsive layout adapting to different screen sizes.
- **Relevant Files:**
  - client/src/styles/
- **Video Timestamp:**

---

### Upon Request (3 marks)

- **Attempted:** YES / NO
- **Description:**
- **Relevant Files:**
- **Video Timestamp:**

---

# DEMONSTRATION VIDEO (10 marks)

- **Description:**  
  The video demonstrates:
  - Application features and navigation
  - API functionality via Hoppscotch
  - Code structure and documentation
  - Design decisions and technology choices
- **Video Timestamp (Full Overview):**

---

# AI USAGE DECLARATION

- **Tools Used:**  
  (e.g., ChatGPT)

- **How AI Was Used:**  
  Used for generating small code snippets, debugging assistance, and documentation guidance.

- **Compliance Statement:**  
  AI tools were used in accordance with assignment guidelines. All architectural and design decisions were made independently.
