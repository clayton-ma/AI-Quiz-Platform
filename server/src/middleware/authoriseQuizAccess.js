import asyncHandler from "express-async-handler";
import Quiz from "../models/quiz";

const authoriseQuizAccess = asyncHandler(async (req, res, next) => {
  const { id } = req.params;

  const quiz = await Quiz.findById(id);
  if (!quiz) return res.status(404).json({ error: "Quiz not found" });

  let quizRight = "forbidden";

  if (group.isAdmin(req.user.user_id)) {
    groupRight = "admin";
  } else if (group.isMember(req.user.user_id)) {
    groupRight = "member";
  } else {
    return res.status(403).json({ error: "Forbidden" });
  }
  req.group = { groupRight };

  next();
});

export default authoriseQuizAccess;
