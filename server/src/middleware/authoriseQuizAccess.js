import asyncHandler from "express-async-handler";
import Quiz from "../models/quiz.js";
import Group from "../models/group.js";

const authoriseQuizAccess = asyncHandler(async (req, res, next) => {
  const { id } = req.params;

  const quiz = await Quiz.findById(id);
  if (!quiz) return res.status(404).json({ error: "Quiz not found" });

  let quizRight = "forbidden";

  const adminGroups = await Group.findByUserAndRole(req.user.user_id, "admin");
  if (adminGroups.length > 0) {
    quizRight = "admin";
  }
  const memberGroups = await Group.findByUserAndRole(
    req.user.user_id,
    "member",
  );
  if (memberGroups.length > 0) {
    quizRight = "member";
  }

  if (quizRight === "forbidden")
    return res.status(403).json({ error: "Forbidden" });

  req.quiz = { id, quizRight };

  next();
});

export default authoriseQuizAccess;
