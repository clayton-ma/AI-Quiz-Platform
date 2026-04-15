import mongoose from "mongoose";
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
 * @property {number} score - The final calculated score (points or count).
 * @property {number} grade_percentage - The percentage score (0-100).
 * @property {Date} started_at - Timestamp when the user began.
 * @property {Date} [completed_at] - Timestamp when the user submitted.
 * @property {Array<AnswerRecord>} answers - The specific responses.
 * @property {string} status - Current state (saved or submitted).
 */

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
    grade_percentage: {
      type: Number,
      default: 0,
    },
    started_at: {
      type: Date,
      default: Date.now,
    },
    completed_at: Date,
    answers: [
      {
        question_id: {
          type: Schema.Types.ObjectId,
          ref: "Question",
          required: true,
        },
        selected_option_id: {
          type: Schema.Types.ObjectId,
          ref: "Option",
          required: true,
        },
        is_correct: { type: Boolean, default: false },
      },
    ],
    status: {
      type: String,
      enum: ["saved", "submitted"],
      default: "saved",
    },
  },
  {
    timestamps: { createdAt: "started_at", updatedAt: "last_updated" },
  },
);

/**
 * Middleware: Update the last_updated timestamp
 */
AttemptSchema.pre("save", function (next) {
  this.last_updated = Date.now();
  next();
});

// /**
//  * Instance Method: Calculate score and finalize the attempt
//  * This fetches the options to verify correctness and updates the score.
//  * @returns {Promise<Attempt>}
//  */
// AttemptSchema.methods.calculateAndSubmit = async function () {
//   if (this.status === "submitted") {
//     throw new Error("This attempt has already been submitted.");
//   }

//   const Option = mongoose.model("Option");
//   let correctCount = 0;

//   // Validate each answer against the Option model
//   for (let answer of this.answers) {
//     const option = await Option.findById(answer.selected_option_id);
//     if (option && option.is_correct) {
//       answer.is_correct = true;
//       correctCount++;
//     } else {
//       answer.is_correct = false;
//     }
//   }

//   this.score = correctCount;
//   this.grade_percentage = (correctCount / this.answers.length) * 100;
//   this.status = "submitted";
//   this.completed_at = Date.now();

//   return this.save();
// };

// /**
//  * Static Method: Get all attempts for a specific user
//  * @param {string} userId
//  */
// AttemptSchema.statics.findByUser = function (userId) {
//   return this.find({ user_id: userId }).sort({ completed_at: -1 });
// };

const Attempt = mongoose.model("Attempt", AttemptSchema);
export default Attempt;
