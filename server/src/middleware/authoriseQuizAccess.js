import asyncHandler from "express-async-handler";
import Quiz from "../models/quiz.js";
import Group from "../models/group.js";

const authoriseQuizAccess = asyncHandler(async (req, res, next) => {
  const { id } = req.params;

  const quiz = await Quiz.findById(id);
  if (!quiz) return res.status(404).json({ errors: "Quiz not found" });

  let right = "forbidden";

  const quizGroupIds = quiz.groups;

  const adminGroup = await Group.findOne({
    _id: { $in: quizGroupIds },
    members: { $elemMatch: { user: req.user.user_id, role: "admin" } },
  });

  if (adminGroup) {
    right = "admin";
  } else {
    const memberGroup = await Group.findOne({
      _id: { $in: quizGroupIds },
      "members.user": req.user.user_id,
    });
    if (memberGroup) right = "member";
  }

  if (right === "forbidden")
    return res.status(403).json({ errors: "Forbidden" });

  req.quiz = { id, right };

  next();
});

export default authoriseQuizAccess;
