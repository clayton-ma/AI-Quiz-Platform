import mongoose from "mongoose";
const { Schema } = mongoose;

/**
 * @typedef {Object} Quiz
 * @property {string} title - The title of the quiz.
 * @property {string} [description] - Optional details about the quiz.
 * @property
 */

const QuizSchema = new Schema({
  title: { type: String, required: true },
  description: String,
  status: {
    type: String,
    enum: ["draft", "published", "archived"],
    default: "draft",
  },
  created_at: { type: Date, default: Date.now },
  updated_at: { type: Date, default: Date.now },
  instant_result: { type: Boolean, default: false },
  length: { type: Number, default: 0 },
});

// Virtual for 1:N relationship with Questions
QuizSchema.virtual("questions", {
  ref: "Question",
  localField: "_id",
  foreignField: "quiz_id",
});

const Quiz = mongoose.model("Quiz", QuizSchema);
export default Quiz;
