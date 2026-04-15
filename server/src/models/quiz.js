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
    description: String,
    status: {
      type: String,
      enum: ["draft", "published", "archived"],
      default: "draft",
    },
    instant_result: { type: Boolean, default: false },
    length: { type: Number, default: 0 },
  },
  { timestamps: { createdAt: "created_at", updatedAt: "updated_at" } },
);

QuizSchema.set("toJSON", { virtuals: true });
QuizSchema.set("toObject", { virtuals: true });

// Virtual for 1:N relationship with Questions
QuizSchema.virtual("questions", {
  ref: "Question",
  localField: "_id",
  foreignField: "quiz_id",
});

QuizSchema.plugin(paginate);

const Quiz = mongoose.model("Quiz", QuizSchema);
export default Quiz;
