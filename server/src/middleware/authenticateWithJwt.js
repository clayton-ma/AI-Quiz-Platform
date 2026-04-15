import dotenv from "dotenv";
import jwt from "jsonwebtoken";
import validateMongoId from "./validateMongoId.js";

dotenv.config();

const authenticateWithJwt = (req, res, next) => {
  // We are using Bearer auth.  The token is in the authorization header.
  const authHeader = req.headers["authorization"];
  const token = authHeader && authHeader.split(" ")[1];

  if (!token) {
    return res.status(401).json({ errors: "Unauthorized" });
  }

  // Check that the token is valid
  try {
    const user = jwt.verify(token, process.env.JWT_SECRET);

    req.user = user;
    // Add user info to the request for the next handler
    validateMongoId(req.user.user_id);
    next();
  } catch (err) {
    console.log(
      `JWT verification failed at URL ${req.url}`,
      err.name,
      err.message,
    );
    return res.status(401).json({ errors: "Invalid token" });
  }
};

export default authenticateWithJwt;
