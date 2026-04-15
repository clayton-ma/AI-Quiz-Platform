import mongoose from "mongoose";
import paginate from "mongoose-paginate-v2";

const { Schema } = mongoose;

/**
 * @typedef {Object} Quiz
 * @property {string} title - The title of the quiz.
 * @property {string} [description] - Optional details about the quiz.
 * @property
 */

const QuizSchema = new Schema(
  {
    name: { type: String, required: true },
    description: { type: String, required: false },
    status: {
      type: String,
      enum: ["draft", "published", "archived"],
      default: "draft",
    },
    instant_result: { type: Boolean, default: false },
    groups: [
      {
        type: Schema.Types.ObjectId,
        ref: "Group",
      },
    ],
    questions: [
      {
        type: Schema.Types.ObjectId,
        ref: "Question",
      },
    ],
  },
  { timestamps: { createdAt: "created_at", updatedAt: "updated_at" } },
);

QuizSchema.plugin(paginate);

const Quiz = mongoose.model("Quiz", QuizSchema);
export default Quiz;
