import mongoose from "mongoose";
import paginate from "mongoose-paginate-v2";
const { Schema } = mongoose;

/**
 * @typedef {Object} Question
 * @property {string} content - The actual question text.
 * @property {string} type - Type of question (multiple-choice or true-false).
 * @property {mongoose.Types.ObjectId[]} options - Array of Option references.
 */

const QuestionSchema = new Schema(
  {
    content: {
      type: String,
      required: [true, "Question content is required"],
    },
    options: [
      {
        type: Schema.Types.ObjectId,
        ref: "Option",
      },
    ],
  },
  { timestamps: true },
);

/**
 * Middleware: Cleanup
 * Cascade delete options when a question is removed
 */
QuestionSchema.pre(
  "deleteOne",
  { document: true, query: false },
  async function (next) {
    await mongoose.model("Option").deleteMany({ _id: { $in: this.options } });
    next();
  },
);

QuestionSchema.plugin(paginate);

const Question = mongoose.model("Question", QuestionSchema);
export default Question;
