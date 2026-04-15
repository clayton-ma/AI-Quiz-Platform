import mongoose from "mongoose";
const { Schema } = mongoose;

/**
 * @typedef {Object} Option
 * @property {string} content - The text or value of the option.
 * @property {boolean} is_correct - Flag indicating if this is the right answer.
 * @property {number} [order] - Optional field for manual sorting/ordering.
 */

const OptionSchema = new Schema(
  {
    content: {
      type: String,
      required: [true, "Option content is required"],
      trim: true,
    },
    is_correct: {
      type: Boolean,
      default: false,
    },
    order: {
      type: Number,
      default: 1,
    },
  },
  { timestamps: true },
);

const Option = mongoose.model("Option", OptionSchema);
export default Option;
