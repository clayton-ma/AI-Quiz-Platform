import mongoose from "mongoose";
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
      trim: true,
    },
    type: {
      type: String,
      enum: ["multiple-choice", "true-false"],
      default: "multiple-choice",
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

// Ensure virtuals are included
QuestionSchema.set("toObject", { virtuals: true });
QuestionSchema.set("toJSON", { virtuals: true });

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

/**
 * Instance Method: Add an option to this question
 * @param {Object} optionData
 * @returns {Promise<Question>}
 */
QuestionSchema.methods.addOption = async function (optionData) {
  const Option = mongoose.model("Option");
  const newOption = await Option.create(optionData);
  this.options.push(newOption._id);
  return this.save();
};

/**
 * Virtual: Get only the correct options for this question
 */
QuestionSchema.virtual("correct_options").get(function () {
  if (!this.populated("options")) return [];
  return this.options.filter((opt) => opt.is_correct);
});

const Question = mongoose.model("Question", QuestionSchema);
export default Question;
