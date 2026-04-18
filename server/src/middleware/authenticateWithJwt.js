import dotenv from "dotenv";
import jwt from "jsonwebtoken";
import validateMongoId from "./validateMongoId.js";

dotenv.config();

/**
 * Middleware to authenticate requests using a JSON Web Token (JWT).
 * Extracts the token from the 'Authorization' header and verifies its integrity.
 * @function authenticateWithJwt
 * @param {import('express').Request} req - Express request object.
 * @param {import('express').Response} res - Express response object.
 * @param {import('express').NextFunction} next - Express next middleware function.
 * @returns {void | import('express').Response}
 * Returns 401 if token is missing or invalid.
 */
const authenticateWithJwt = (req, res, next) => {
  // Extract Bearer token from the Authorization header (e.g., "Bearer <token>")
  const authHeader = req.headers["authorization"];
  const token = authHeader && authHeader.split(" ")[1];

  // Rejects the request with a 401 Unauthorized status if no token or incorrect format of token attached in the header
  if (!token) {
    return res.status(401).json({ message: "Unauthorized" });
  }

  // Check that the token is valid
  try {
    // 1. Verify the signature using the environment secret
    const user = jwt.verify(token, process.env.JWT_SECRET);

    /**
     * Attach decoded user id to the request.
     * @type {Object}
     * @property {string} user_id - The authenticated user's unique ID.
     */
    req.user = user;

    // 2. Security Check: Validate that the extracted user_id is a properly formatted MongoID
    validateMongoId(req.user.user_id);

    next();
  } catch (err) {
    return res.status(401).json({ message: "Invalid token" });
  }
};

export default authenticateWithJwt;
