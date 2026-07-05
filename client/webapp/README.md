# AI-Driven Quiz Platform - Frontend

This is the frontend client for the AI-Driven Quiz Platform developed by Clayton Ma for IFN666. It is built with **React**, **Vite**, and **Mantine**. The platform provides user authentication, group management, quiz creation and editing, and AI-powered question generation using Gemini.

## Purpose

The purpose of this frontend is to provide a responsive, intuitive, and secure user interface that interfaces with the backend API. It handles the user experience for digitizing assessments, managing group hierarchies, and facilitating interaction with Large Language Models (LLMs) to automate the creation of educational content.

## Architecture

The application follows a standard client-server architecture using a feature-based folder structure:

- **`src/app`**: Contains application-level configuration, routing, and global providers.
- **`src/assets`**: Static assets such as images and global styles.
- **`src/components`**: Reusable UI components (e.g., layouts, buttons, inputs).
- **`src/features`**: Core business logic modules (e.g., `auth`, `quizzes`, `groups`). Each feature contains its own:
  - `api`: API service calls.
  - `components`: Feature-specific UI components.
  - `pages`: Routed pages for the feature.
- **`src/services`**: Shared API and utility services.
- **`src/utils`**: Helper functions and shared utilities.

## Dependencies

- `@mantine/core`: ^8.3.18
- `@mantine/form`: ^8.3.18
- `@mantine/notifications`: ^8.3.18
- `@tabler/icons-react`: ^3.40.0
- `react`: ^19.2.4
- `react-dom`: ^19.2.4
- `react-router`: ^7.13.1
- `react-router-dom`: ^7.13.1

## Installation & Setup

1.  **Clone the repository**

    ```bash
    git clone <repository-url>
    cd <project-folder-name>
    ```

2.  **Install dependencies**

    ```bash
    npm install
    ```

3.  **Configure Environment Variables**
    Create a `.env` file in the root directory and add the following:

    ```env
    VITE_APIURL=<<your_api_url>>
    ```

4.  **Run the application**
    Ensure your backend server is running, then start the client:

    ```bash
    npm run dev
    ```

## How to Contribute

To maintain high code quality, please adhere to the following guidelines:

1.  **JSDoc**: All services, hooks, and utility functions must be documented using JSDoc syntax.
2.  **Error Handling**: Utilize the `showNotificationErrors(errors)` utility to handle and display errors returned from the backend.
3.  **Branching**: Submit all changes via Pull Request from a `feature/feature-name` or `bugfix/issue-name` branch.

## Issue Reporting

Please use the [GitHub Issue Tracker](https://www.google.com/search?q=link-to-your-repo/issues) to report bugs. To ensure a fast resolution, please include:

- **Context**: A brief description of the issue.
- **Endpoint**: The affected API endpoint (if applicable).
- **Payload**: The request body or data used during the action.
- **Logs**: The specific error message or status code received.
