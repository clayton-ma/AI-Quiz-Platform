import mongoose from "mongoose";
import paginate from "mongoose-paginate-v2";
const { Schema } = mongoose;

/**
 * @typedef {Object} Question
 * @property {string} content - The actual question text.
 * @property {Array<ObjectId>} options - References to Option documents that belong to this question (One-to-Many).
 */

/** @type {Schema} */
const QuestionSchema = new Schema({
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
});

/**
 * Pre deleteOne middleware to cascade delete options when a question is removed
 */
QuestionSchema.pre(
  "deleteOne",
  { document: true, query: false },
  async function () {
    await mongoose.model("Option").deleteMany({ _id: { $in: this.options } });
  },
);

/**
 * Pre deleteMany middleware to cascade delete options when a question is removed
 */
QuestionSchema.pre("deleteMany", async function () {
  const filter = this.getFilter();
  const questions = await this.model.find(filter).select("options");
  const optionIds = questions.flatMap((q) => q.options);
  await mongoose.model("Option").deleteMany({
    _id: { $in: optionIds },
  });
});

// Add pagination plugin to the Question schema
QuestionSchema.plugin(paginate);

const Question = mongoose.model("Question", QuestionSchema);
export default Question;
