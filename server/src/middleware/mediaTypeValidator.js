const mediaTypeValidator = (req, res, next) => {
  const contentType = req.headers["content-type"];
  if (contentType !== "application/json") {
    return res.status(415).json({ errors: "Unsupported Media Type" });
  }
  next();
};

export default mediaTypeValidator;
