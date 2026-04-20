import asyncHandler from "express-async-handler";
import Quiz from "../models/quiz.js";
import Group from "../models/group.js";

/**
 * Middleware to authorize user access to a specific Quiz based on Group membership. Attach the quiz id and right to the request. Access Hierarchy:
 * 1. **admin**: User is an 'admin' in at least one group linked to the quiz.
 * 2. **member**: User is a 'member' in at least one group linked to the quiz.
 * 3. **forbidden**: User has no valid relationship with any group linked to the quiz.
 * @function authorizeQuizAccess
 * @param {import('express').Request} req - Express request object. Expects `req.params.id` and `req.user.user_id` from auth middleware.
 * @param {import('express').Response} res - Express response object.
 * @param {import('express').NextFunction} next - Express next middleware function.
 * @returns {Promise<void | import('express').Response>}
 * Returns 404 if quiz missing, 403 if unauthorized.
 */
const authoriseQuizAccess = asyncHandler(async (req, res, next) => {
  const { id } = req.params;

  // Verify quiz existence
  const quiz = await Quiz.findById(id);
  if (!quiz) return res.status(404).json({ message: "Quiz not found" });

  let right = "forbidden";

  // Set the list of group id that have access to this quiz
  const quizGroupIds = quiz.groups;

  // 1. Check for if the user have admin rights in one of the quiz groups.
  const adminGroup = await Group.findOne({
    _id: { $in: quizGroupIds },
    members: { $elemMatch: { user: req.user.user_id, role: "admin" } },
  });

  if (adminGroup) {
    right = "admin";
  } else {
    // 2. Check for if the user have member rights in one of the quiz groups.
    const memberGroup = await Group.findOne({
      _id: { $in: quizGroupIds },
      "members.user": req.user.user_id,
    });
    if (memberGroup) right = "member";
  }

  // Rejects the request with a 403 Forbidden status if the user does not possess 'admin' or 'member' privileges in any of the groups associated with this quiz.
  if (right === "forbidden")
    return res.status(403).json({ message: "Forbidden" });

  // Attach authorization results to the request object for downstream controllers.
  req.quiz = { id, right };

  next();
});

export default authoriseQuizAccess;
