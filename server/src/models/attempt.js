import mongoose from "mongoose";
import paginate from "mongoose-paginate-v2";
const { Schema } = mongoose;

/**
 * @typedef {Object} AnswerRecord
 * @property {mongoose.Types.ObjectId} question_id - Reference to the Question.
 * @property {mongoose.Types.ObjectId} selected_option_id - Reference to the chosen Option.
 * @property {boolean} is_correct - Calculated result at time of submission.
 */

/**
 * @typedef {Object} Attempt
 * @property {mongoose.Types.ObjectId} user_id - The User who took the quiz.
 * @property {mongoose.Types.ObjectId} quiz_id - The Quiz template used.
 * @property {number} score - The number of correct questions.
 * @property {Array<AnswerRecord>} answers - The specific responses.
 * @property {string} status - Current state (saved or submitted).
 */

/** @type {Schema} */
const AttemptSchema = new Schema(
  {
    user_id: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: [true, "User ID is required"],
    },
    quiz_id: {
      type: Schema.Types.ObjectId,
      ref: "Quiz",
      required: [true, "Quiz ID is required"],
    },
    score: {
      type: Number,
      default: 0,
    },
    answers: [
      {
        question_id: {
          type: Schema.Types.ObjectId,
          ref: "Question",
        },
        selected_option_id: {
          type: Schema.Types.ObjectId,
          ref: "Option",
        },
      },
    ],
    status: {
      type: String,
      enum: ["saved", "submitted"],
      default: "saved",
    },
  },
  {
    timestamps: true,
  },
);

// Add pagination plugin to the Attempt schema
AttemptSchema.plugin(paginate);

const Attempt = mongoose.model("Attempt", AttemptSchema);
export default Attempt;
