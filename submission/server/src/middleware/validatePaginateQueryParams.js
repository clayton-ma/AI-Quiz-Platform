import { query, validationResult } from "express-validator";

/**
 * Middleware to validate, sanitize, and normalize pagination query parameters.
 * @description
 * 1. Validates 'page' and 'limit' as positive integers.
 * 2. Sanitizes inputs to integers.
 * 3. Enforces a maximum limit of 20.
 * 4. Attaches a normalized `paginate` object to the Request.
 * @type {Array<import('express').RequestHandler>}
 */
const validatePaginateQueryParams = [
  // Validate and sanitize page query parameter
  query("page")
    .optional()
    .isInt({ min: 1 })
    .withMessage("Page must be a positive integer")
    .toInt(),

  // Validate and sanitize limit query parameter
  query("limit")
    .optional()
    .isInt({ min: 1 })
    .withMessage("Limit must be a positive integer")
    .toInt(),

  // Middleware to check for validation errors
  (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res
        .status(400)
        .json({ message: "Validation error", errors: errors.array() });
    }
    if (!req.paginate) {
      req.paginate = {};
    }
    // Set defaults: page 1, max limit 20
    req.paginate.page = parseInt(req.query.page, 10) || 1;
    req.paginate.limit = Math.min(parseInt(req.query.limit, 10) || 20, 20);

    next();
  },
];

export default validatePaginateQueryParams;
