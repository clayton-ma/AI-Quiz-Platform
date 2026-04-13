import mongoose from "mongoose";
const { Schema } = mongoose;

/**
 * @typedef {Object} Quiz
 * @property {string} name - The name of the quiz.
 * @property {string} [description] - Optional details about the quiz.
 * @property
 */

const QuizSchema = new Schema({
  name: { type: String, required: true },
  description: String,
  status: {
    type: String,
    enum: ["draft", "published", "archived"],
    default: "draft",
  },
  created_at: { type: Date, default: Date.now },
  updated_at: { type: Date, default: Date.now },
  instant_result: { type: Boolean, default: false },
  questions: [{ type: Schema.Types.ObjectId, ref: "Question" }],
  length: { type: Number, default: 0 },
});

const Quiz = mongoose.model("Quiz", QuizSchema);
export default Quiz;
