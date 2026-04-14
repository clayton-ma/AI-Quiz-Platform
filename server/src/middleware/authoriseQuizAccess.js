import asyncHandler from "express-async-handler";
import Quiz from "../models/quiz.js";
import Group from "../models/group.js";

const authoriseQuizAccess = asyncHandler(async (req, res, next) => {
  const { id } = req.params;

  const quiz = await Quiz.findById(id);
  if (!quiz) return res.status(404).json({ error: "Quiz not found" });

  let quizRight = "forbidden";

  const groups = await Group.find({ quizzes: id });
  if (groups.length === 0) {
    return res.status(403).json({ error: "Forbidden" });
  }

  if (groups.some((group) => group.isAdmin(req.user.user_id))) {
    quizRight = "admin";
  } else if (groups.some((group) => group.isMember(req.user.user_id))) {
    quizRight = "member";
  } else {
    return res.status(403).json({ error: "Forbidden" });
  }

  req.quiz_access = quizRight;

  next();
});

export default authoriseQuizAccess;
