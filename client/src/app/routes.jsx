import { BrowserRouter, Routes, Route } from "react-router-dom";
import App from "./App";
import Home from "./pages/HomePage";
import About from "./pages/AboutPage";
import Profile from "../features/user/pages/ProfilePage";
import ListQuiz from "../features/quiz/pages/ListQuizPage";
import EditQuiz from "../features/quiz/pages/EditQuizPage";
import ViewQuiz from "../features/quiz/pages/ViewQuizPage";
import ListGroup from "../features/group/pages/ListGroupPage";
import EditGroup from "../features/group/pages/EditGroupPage";
import CreateGroup from "../features/group/pages/CreateGroupPage";
import Register from "../features/auth/pages/RegisterPage";
import ForgotPassword from "../features/auth/pages/ForgotPasswordPage";
import Login from "../features/auth/pages/LoginPage";
import ProtectedRoute from "./ProtectedRoute";
import NoPage from "./pages/NoPage";
import CreateQuiz from "../features/quiz/pages/CreateQuizPage";
import ListAttemptPage from "../features/attempt/page/ListAttemptPage";
import ViewAttemptPage from "../features/attempt/page/ViewAttemptPage";
import TakeAttemptPage from "../features/attempt/page/TakeAttemptPage";

export default function MainRoutes() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<App />}>
          <Route index element={<Home />} />
          <Route path="about" element={<About />} />

          <Route element={<ProtectedRoute />}>
            <Route path="profile" element={<Profile />} />
            <Route path="quiz">
              <Route path="" element={<ListQuiz />} />
              <Route path="edit-quiz/:quizId" element={<EditQuiz />} />
              <Route path="view-quiz/:quizId" element={<ViewQuiz />} />
              <Route path="create-quiz" element={<CreateQuiz />} />
            </Route>
            <Route path="group">
              <Route path="" element={<ListGroup />} />
              <Route path="edit-group/:groupId" element={<EditGroup />} />
              <Route path="create-group" element={<CreateGroup />} />
            </Route>
            <Route path="attempt">
              <Route path="quiz/:quizId" element={<ListAttemptPage />} />
              <Route
                path="view-attempt/:attemptId"
                element={<ViewAttemptPage />}
              />
              <Route
                path="take/:quizId/:attemptId"
                element={<TakeAttemptPage />}
              />
            </Route>
          </Route>

          <Route path="auth">
            <Route path="register" element={<Register />} />
            <Route path="forgot-password" element={<ForgotPassword />} />
            <Route path="login" element={<Login />} />
          </Route>

          <Route path="*" element={<NoPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
