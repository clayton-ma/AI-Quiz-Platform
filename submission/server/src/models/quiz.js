import mongoose from "mongoose";
import paginate from "mongoose-paginate-v2";

const { Schema } = mongoose;

/**
 * @typedef {Object} Quiz
 * @property {string} name - The name of the quiz.
 * @property {string} [description] - Optional details about the quiz.
 * @property {string} status - The current state of the quiz (draft, published, archived).
 * @property {boolean} instant_result - Whether to show results immediately after submission.
 * @property {Array<ObjectId>} groups - References to Group documents that have access to this quiz (Many-to-Many).
 * @property {Array<ObjectId>} questions - References to Question documents that belong to this quiz (One-to-Many).
 */

/** @type {Schema} */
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
  { timestamps: true },
);

/**
 * Pre deleteOne middleware to cascade delete questions when a quiz is removed
 */
QuizSchema.pre(
  "deleteOne",
  { document: true, query: false },
  async function () {
    await mongoose
      .model("Question")
      .deleteMany({ _id: { $in: this.questions } });
  },
);

// Add pagination plugin to the Quiz schema
QuizSchema.plugin(paginate);

const Quiz = mongoose.model("Quiz", QuizSchema);
export default Quiz;
