import { useEffect, useReducer, useCallback, useState } from "react";
import {
  Container,
  Button,
  Group,
  Stack,
  Title,
  Divider,
  Text,
  ActionIcon,
} from "@mantine/core";
import {
  IconPlus,
  IconDeviceFloppy,
  IconRocket,
  IconArrowLeft,
  IconSparkles,
} from "@tabler/icons-react";
import { useParams, useNavigate } from "react-router-dom";

import PageTitle from "../../../components/ui/PageTitle";

import {
  fetchQuizByIdForEdit,
  generateQuestions,
  updateQuiz,
  publishQuiz,
} from "../api";

import ConfirmDialog from "@/components/ui/ConfirmDialog";

import { fetchGroups } from "../../group/api";
import ShowErrorNotification from "@/components/ui/ShowErrorNotification";
import ShowNotification from "@/components/ui/ShowNotification";

import EditQuestionCard from "../components/EditQuestionCard";
import EditQuizMetadata from "../components/EditQuizMetadata";
import GenerateQuestionModal from "../components/GenerateQuestionModal";

// Since this page has complex state management with nested structures (quiz metadata + list of questions with options), we will use useReducer for better state handling and immutability.
// We tried to use simple useState with nested objects but it became cumbersome to update deeply nested state (like updating a specific question's content or options) without mutating state directly, which can lead to bugs. The reducer pattern allows us to centralize all state updates in one place and makes it easier to reason about how state changes in response to different actions (like adding a question, updating metadata, etc.). It also improves code readability and maintainability as the logic for state updates is organized and predictable.

// Initial state structure for the quiz being edited
const initialState = {
  metadata: {
    name: "",
    temId: undefined, //id for client only
    description: "",
    groupIds: [],
    instant_result: false,
    status: "draft",
  },
  questions: [],
};

// Reducer function to manage quiz state updates based on dispatched actions
function reducer(state, action) {
  switch (action.type) {
    // Replace the entire quiz state (metadata + questions) when loading from server or after generating questions to ensure consistency. This is especially important after generating questions, as we want to replace the old questions with the newly generated ones while keeping the metadata intact.+
    // When we load the quiz data from the server, we set both metadata and questions in one action to ensure state consistency.
    case "SET_QUIZ":
      return {
        ...state,
        metadata: {
          ...state.metadata,
          temId: action.payload.temId,
          name: action.payload.name,
          description: action.payload.description,
          groupIds: action.payload.groupIds,
          instant_result: action.payload.instant_result,
          status: action.payload.status,
        },
        questions: action.payload.questions,
      };

    // Replace only the metadata fields when they are updated in the EditQuizMetadata component. This allows us to keep the questions intact while updating quiz-level information like name, description, groups, etc.
    case "SET_METADATA":
      return { ...state, metadata: { ...state.metadata, ...action.payload } };

    // Add a new question with default empty content and options. We set temId to undefined for new questions so that when we send the data to the server, it knows to create a new question instead of trying to update an existing one. The server will generate a valid ObjectId for the new question when it is saved.
    case "ADD_QUESTION":
      return {
        ...state,
        questions: [
          ...state.questions,
          {
            temId: crypto.randomUUID(), // Let MongoDB generate a valid ObjectId
            content: "",
            options: [
              { temId: crypto.randomUUID(), content: "", is_correct: true },
              { temId: crypto.randomUUID(), content: "", is_correct: false },
            ],
          },
        ],
      };

    // Add multiple new questions with default empty content and options. We set temId to undefined for new questions so that when we send the data to the server, it knows to create a new question instead of trying to update an existing one. The server will generate a valid ObjectId for the new question when it is saved.
    case "ADD_QUESTIONS":
      return {
        ...state,
        questions: [
          ...state.questions,
          ...action.payload.map((q) => ({
            temId: crypto.randomUUID(),
            content: q.content || "",
            options: q.options
              ? q.options.map((o) => ({
                  temId: crypto.randomUUID(),
                  content: o.content || "",
                  is_correct: o.is_correct,
                }))
              : [
                  {
                    temId: crypto.randomUUID(),
                    content: "",
                    is_correct: false,
                  },
                  {
                    temId: crypto.randomUUID(),
                    content: "",
                    is_correct: false,
                  },
                ],
          })),
        ],
      };

    // Delete a question by filtering it out of the questions array based on its temId. This ensures immutability by creating a new array without the deleted question instead of mutating the existing state directly.
    case "DELETE_QUESTION":
      return {
        ...state,
        questions: state.questions.filter((q) => q.temId !== action.payload),
      };

    // Sync updates to a specific question by mapping over the questions array and replacing the question that matches the temId with the updated question data. This allows us to update a specific question's content or options without affecting other questions in the state. We rely on temId to identify which question to update, and we ensure that the updated question data is correctly merged into the state while keeping the rest of the questions unchanged.
    case "SYNC_QUESTION":
      return {
        ...state,
        questions: state.questions.map((q) =>
          q.temId === action.payload.temId ? action.payload : q,
        ),
      };

    // Replace the entire questions array when we want to set a new list of questions, such as after generating questions from the AI generator. This allows us to easily replace all existing questions with the newly generated ones while keeping the quiz metadata intact. We use this action to ensure that the state is updated in an immutable way by creating a new array of questions instead of mutating the existing state directly.
    case "SET_QUESTIONS":
      return {
        ...state,
        questions: action.payload,
      };

    default:
      return state;
  }
}

// The EditQuizPage component is responsible for loading the quiz data for editing, managing the quiz state using a reducer, and providing UI for editing quiz metadata and questions. It also handles actions like adding questions, generating questions using AI, saving changes, and publishing the quiz. The component uses various hooks for state management, side effects, and navigation, and it interacts with the API to fetch and update quiz data.
export default function EditQuizPage() {
  const [state, dispatch] = useReducer(reducer, initialState);
  // As groupp data is a list of available list, it will not be changed after initial definition and not be uploaded to server. It will use a separate state.
  const [groupsData, setGroupsData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [generateOpen, setGenerateOpen] = useState(false);
  const [topics, setTopics] = useState("");
  const [numQuestions, setNumQuestions] = useState(5);
  const [confirmPublishOpen, setConfirmPublishOpen] = useState(false);
  const { quizId } = useParams();
  const navigate = useNavigate();

  // Load quiz and group data from server
  useEffect(() => {
    const load = async () => {
      try {
        const quiz = await fetchQuizByIdForEdit(quizId);

        // if the quiz is already published, show error and redirect to quiz attempt page, as published quizzes cannot be edited
        if (quiz.status === "published") {
          ShowNotification({
            title: "Access Denied",
            message: "Published quizzes cannot be edited.",
            type: "error",
          });
          return navigate(`/quiz/attempt/${quizId}`);
        }

        // fetch groups that the user is admin of.
        const groups = await fetchGroups({ role: "admin" });
        setGroupsData(
          groups.data.map((g) => ({
            value: g._id,
            label: g.name,
          })),
        );

        // Set all quiz data with data from server
        dispatch({
          type: "SET_QUIZ",
          payload: {
            name: quiz.name || "",
            description: quiz.description || "",
            temId: quiz._id || undefined,
            groupIds: quiz.groups || [],
            instant_result: quiz.instant_result ?? true,
            status: quiz.status || "draft",
            questions:
              quiz.questions.map((q) => ({
                ...q,
                temId: q._id || crypto.randomUUID(),
                options: q.options.map((o) => ({
                  ...o,
                  temId: o._id || crypto.randomUUID(),
                })),
              })) || [],
          },
        });
      } catch (errors) {
        ShowErrorNotification(errors);
      } finally {
        setLoading(false);
      }
    };

    load();
  }, [quizId]);

  // Add a new question with blank content and default options
  const addQuestion = useCallback(() => {
    dispatch({ type: "ADD_QUESTION" });
  }, []);

  // Generate questions using AI
  const handleGenerateQuestions = useCallback(async () => {
    try {
      setLoading(true);

      const res = await generateQuestions(topics, numQuestions);

      if (!res || !res.questions) {
        throw new Error("Failed to generate questions. Please try again.");
      }

      dispatch({
        type: "ADD_QUESTIONS",
        payload: res.questions,
      });

      ShowNotification({
        title: "Success",
        message: "Questions generated successfully",
        type: "success",
      });
      setGenerateOpen(false);
    } catch (err) {
      ShowErrorNotification(err);
    } finally {
      setLoading(false);
    }
  }, [topics, numQuestions, quizId]);

  const saveQuiz = useCallback(async () => {
    try {
      // the temId is only for client side. the server will replace and generate a new valid ObjectId for each question when saving to database. So we don't need to assign _id for each question here.
      const payload = {
        ...state.metadata,
        questions: state.questions,
      };

      await updateQuiz(quizId, payload);

      ShowNotification({
        title: "Success",
        message: "Quiz saved successfully",
        type: "success",
      });
    } catch (errors) {
      ShowErrorNotification(errors);
    }
  }, [state, quizId]);

  const handlePublish = useCallback(async () => {
    try {
      // Before publishing, the quiz will be saved first.
      await saveQuiz();
      await publishQuiz(quizId);
      navigate(`/quiz/${quizId}/attempts`);
      ShowNotification({
        title: "Success",
        message: "Quiz published successfully",
        type: "success",
      });
    } catch (errors) {
      ShowErrorNotification(errors);
    }
  }, [saveQuiz, quizId, navigate]);

  // UI
  return (
    <Container size="md" py="xl">
      <GenerateQuestionModal
        opened={generateOpen}
        onClose={() => setGenerateOpen(false)}
        topics={topics}
        setTopics={setTopics}
        numQuestions={numQuestions}
        setNumQuestions={setNumQuestions}
        onGenerate={handleGenerateQuestions}
        loading={loading}
      />

      <ConfirmDialog
        opened={confirmPublishOpen}
        onClose={() => setConfirmPublishOpen(false)}
        onConfirm={() => {
          setConfirmPublishOpen(false);
          handlePublish();
        }}
        title="Confirm Action"
        message="Do you want to save and publish the quiz? Once published, the quiz cannot be edited."
        confirmLabel="Confirm"
        confirmColor="red"
        loading={loading}
      />

      <PageTitle title="Edit Quiz" backLink="/quiz">
        <Group>
          <Button
            variant="outline"
            color="blue"
            leftSection={<IconRocket size={18} />}
            onClick={() => setConfirmPublishOpen(true)}
            loading={loading}
          >
            Publish
          </Button>

          <Button
            leftSection={<IconDeviceFloppy size={18} />}
            onClick={saveQuiz}
            loading={loading}
          >
            Save Changes
          </Button>
        </Group>
      </PageTitle>

      <Stack gap="xl">
        <EditQuizMetadata
          metadata={state.metadata}
          dispatch={dispatch}
          groupsData={groupsData}
        />

        <Divider label="Questions" labelPosition="center" />

        <Group justify="space-between">
          <Title order={4}>Quiz Questions ({state.questions.length})</Title>
          <Button
            variant="light"
            leftSection={<IconSparkles size={18} />}
            onClick={() => setGenerateOpen(true)}
          >
            AI Generator
          </Button>
        </Group>

        <Stack gap="md">
          {state.questions.map((q, index) => (
            <EditQuestionCard
              key={q.temId || index}
              q={q}
              index={index}
              dispatch={dispatch}
            />
          ))}

          <Button
            variant="outline"
            leftSection={<IconPlus size={18} />}
            onClick={addQuestion}
            fullWidth
            mt="md"
          >
            Add Question Manually
          </Button>
        </Stack>
      </Stack>
    </Container>
  );
}
