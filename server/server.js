import express from "express";
import mongoose from "mongoose";
import fs from "fs";
import morgan from "morgan";
import path from "path";
import { fileURLToPath } from "url";
import indexRouter from "./src/routes/index.js";
import cors from "cors";

const app = express();

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const accessLogStream = fs.createWriteStream(
  path.join(__dirname, "access.log"),
  {
    flags: "a",
  },
);

// setup the logger
app.use(morgan("combined", { stream: accessLogStream }));

const mongoDB = process.env.MONGODB_URI || "mongodb://localhost:27017/a02";

main().catch((err) => console.log(err));

async function main() {
  await mongoose.connect(mongoDB);
}

// Middleware
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true }));
app.use(
  cors({
    exposedHeaders: ["Authorization", "Link"],
    origin: "*",
  }),
);




app.use((req, res, next) => {
  console.log(`Received request for route: ${req.originalUrl}`);
  next();
});

app.use("/api", indexRouter);

const PORT = process.env.PORT || 1989;
app.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`);
});

export default app;
