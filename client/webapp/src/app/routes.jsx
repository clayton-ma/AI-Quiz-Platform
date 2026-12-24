import { BrowserRouter, Routes, Route } from "react-router-dom";
import App from "./App";
import Home from "./pages/HomePage";
import About from "./pages/AboutPage";
import Profile from "../features/user/pages/ProfilePage";
import ListQuiz from "../features/quiz/pages/ListQuizPage";
import EditQuiz from "../features/quiz/pages/EditQuizPage";
import ListGroup from "../features/group/pages/ListGroupPage";
import EditGroup from "../features/group/pages/EditGroupPage";
import Register from "../features/auth/pages/RegisterPage";
import Login from "../features/auth/pages/LoginPage";
import ProtectedRoute from "./ProtectedRoute";
import NoPage from "./pages/NoPage";
import CreateQuiz from "../features/quiz/pages/CreateQuizPage";
import ListAttemptPage from "../features/attempt/page/ListAttemptPage";
import ViewAttemptPage from "../features/attempt/page/ViewAttemptPage";
import TakeAttemptPage from "../features/attempt/page/TakeAttemptPage";
import { lazy, Suspense } from "react";
import LoadingState from "../components/ui/LoadingState";

// Past-paper pages load math.js + KaTeX, so they are split into their own chunk
const PastPaperBrowse = lazy(() => import("../features/pastpaper/pages/BrowsePage"));
const PastPaperQuestion = lazy(() => import("../features/pastpaper/pages/QuestionPage"));
const PastPaperPractice = lazy(() => import("../features/pastpaper/pages/PracticePage"));
const PastPaperReview = lazy(() => import("../features/pastpaper/pages/ReviewPage"));
const lazyPage = (Page) => (
  <Suspense fallback={<LoadingState />}>
    <Page />
  </Suspense>
);

export default function MainRoutes() {
  return (
    <BrowserRouter basename="/assignment2">
      <Routes>
        <Route element={<App />}>
          <Route index element={<Home />} />
          <Route path="about" element={<About />} />

          {/* Past-paper bank: public browsing and practice */}
          <Route path="pastpaper">
            <Route path="" element={lazyPage(PastPaperBrowse)} />
            <Route path="q/:id" element={lazyPage(PastPaperQuestion)} />
            <Route path="practice" element={lazyPage(PastPaperPractice)} />
          </Route>

          <Route element={<ProtectedRoute />}>
            <Route path="profile" element={<Profile />} />
            {/* Admin-only (checked in the page and on the server) */}
            <Route path="pastpaper/review/:id" element={lazyPage(PastPaperReview)} />
            <Route path="quiz">
              <Route path="" element={<ListQuiz />} />
              <Route path="edit-quiz/:quizId" element={<EditQuiz />} />
              <Route path="create-quiz" element={<CreateQuiz />} />
            </Route>
            <Route path="group">
              <Route path="" element={<ListGroup />} />
              <Route path="edit-group/:groupId" element={<EditGroup />} />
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
            <Route path="login" element={<Login />} />
          </Route>

          <Route path="*" element={<NoPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
