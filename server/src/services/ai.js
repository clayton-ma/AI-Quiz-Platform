/**
 * @file src/services/aiGenerator.js
 * @description Service to generate quizzes and questions using OpenAI and save them to the database.
 */

import OpenAI from "openai";
import Quiz from "../models/quiz.js";
import Question from "../models/question.js";
import Option from "../models/option.js";

const client = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

/**
 * Generates a quiz and questions based on a topic and saves them.
 * @param {string} topic - The subject of the quiz.
 * @param {number} [numQuestions=5] - Number of questions to generate.
 * @returns {Promise<Object>} The created Quiz document.
 */
export async function generateAndSaveQuiz(topic, numQuestions = 5) {
  const prompt = `Generate a quiz about "${topic}" with ${numQuestions} questions. 
    Return the response strictly as a JSON object with the following structure:
    {
      "title": "Quiz Title",
      "description": "Quiz Description",
      "questions": [
        {
          "content": "Question text?",
          "type": "multiple-choice",
          "options": [
            { "content": "Option 1", "is_correct": true },
            { "content": "Option 2", "is_correct": false }
          ]
        }
      ]
    }`;

  try {
    const response = await client.chat.completions.create({
      model: "gpt-4o",
      messages: [{ role: "user", content: prompt }],
      response_format: { type: "json_object" },
    });

    const aiData = JSON.parse(response.choices[0].message.content);

    // 1. Create the Quiz
    const quiz = new Quiz({
      title: aiData.title,
      description: aiData.description,
      status: "published",
    });
    await quiz.save();

    // 2. Create Questions and Options
    for (const qData of aiData.questions) {
      const question = new Question({
        content: qData.content,
        type: qData.type,
        quiz_id: quiz._id, // Assuming the virtual ref logic or manual link
      });
      await question.save();

      const optionIds = [];
      for (const optData of qData.options) {
        const option = await Option.create({
          content: optData.content,
          is_correct: optData.is_correct,
        });
        optionIds.push(option._id);
      }

      // Link options to question
      question.options = optionIds;
      await question.save();
    }

    return quiz;
  } catch (errors) {
    console.error("AI Generation Error:", errors);
    throw new Error("Failed to generate quiz via AI");
  }
}
