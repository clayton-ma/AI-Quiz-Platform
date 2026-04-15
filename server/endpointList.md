# AI Learning Platform API Documentation (v1)

## 🔐 Authentication (`/auth`)

_Handles identity, session management, and security._

| Method | Endpoint         | Description                                  |
| :----- | :--------------- | :------------------------------------------- |
| `POST` | `/auth/register` | Create a new learner or instructor account.  |
| `POST` | `/auth/login`    | Exchange credentials for a JWT/Access Token. |

(review)
| `POST` | `/auth/logout` | Invalidate current session/token. |
| `POST` | `/auth/refresh` | Issue a new access token using a refresh token. |

---

## 👤 User Management (`/user`)

_Handles profile data and personal learning progress._

| Method | Endpoint | Description                                     |
| :----- | :------- | :---------------------------------------------- |
| `GET`  | `/user`  | Retrieve the authenticated user's profile info. |
| `PUT`  | `/user`  | Update user details (bio, avatar, interests).   |

## \*\*(delete user?)

## 📝 Quiz Management (`/quiz`)

_Endpoints for creating, managing, and taking quizzes._

| Method   | Endpoint            | Description                                                                                                                          |
| :------- | :------------------ | :----------------------------------------------------------------------------------------------------------------------------------- |
| `GET`    | `/quiz`             | **List:** Retrieve the metadata of the quizzes created by the user.                                                                  |
| `POST`   | `/quiz`             | **Create:** Manually create a new quiz.                                                                                              |
| `GET`    | `/quiz/:id`         | **Learner Fetch:** Returns quiz + questions + options. <br>_(Does NOT include correct answers)._                                     |
| `PUT`    | `/quiz/:id`         | **Update:** Edit questions, title, or settings of an existing quiz.                                                                  |
| `DELETE` | `/quiz/:id`         | **Delete:** Remove a quiz from the platform.                                                                                         |
| `GET`    | `/quiz/:id/edit`    | **Full Fetch:** Returns quiz metadata + questions + options + **correct answers**. <br>_(Strictly restricted to Group Admin/Owner)._ |
| `POST`   | `/quiz/:id/publish` | **Action:** Change quiz status from `draft` to `published`.                                                                          |
| `POST`   | `/quiz/:id/submit`  | **Take:** Submit answers for a quiz attempt.                                                                                         |
| `GET`    | `/quiz/:id/results` | **Review:** Get score and AI feedback for a specific attempt.                                                                        |

(pending review)
| `POST` | `/quiz/generate` | **AI Create:** Generate a quiz via AI from a topic/file. |

---

## 👥 Group Management (`/group`)

_Handles the creation and administration of learning cohorts._

| Method   | Endpoint     | Description                                                                                                                                   |
| :------- | :----------- | :-------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET`    | `/group`     | **List:** View all name, id , your role of groups the user owns or belongs to.                                                                |
| `GET`    | `/group/:id` | **View:** Get group details, member list(email and name), and admin list(admin and name). Only admin name if user is the member of the group. |
| `POST`   | `/group`     | **Create:** Establish a new group.                                                                                                            |
| `PUT`    | `/group/:id` | **Update:** Edit group name, admin list and member list.                                                                                      |
| `DELETE` | `/group/:id` | **Delete:** Dissolve the group (Owner only).                                                                                                  |

(review) | `POST` | `/group/:id/members` | **Manage:** Add/Invite members to the group. |
| `DELETE` | `/group/:id/members/:userId` | **Manage:** Remove a specific member from the group. |

---

## 🤖 AI Learning Tools (`/etc`)

_Extended AI capabilities for the platform._

| Method | Endpoint        | Description                                             |
| :----- | :-------------- | :------------------------------------------------------ |
| `POST` | `/ai/summarize` | Summarize long-form educational content.                |
| `POST` | `/ai/roadmap`   | Generate a custom learning path based on a goal.        |
| `POST` | `/ai/explain`   | AI-powered "Deep Dive" explanation of a specific topic. |
