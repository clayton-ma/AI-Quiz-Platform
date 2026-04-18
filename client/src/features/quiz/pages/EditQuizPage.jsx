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

import {
  fetchQuizByIdForEdit,
  generateQuestions,
  updateQuiz,
  publishQuiz,
} from "../api";

import { fetchGroups } from "../../group/api";
import ShowErrorNotification from "@/components/ui/ShowErrorNotification";
import ShowNotification from "@/components/ui/ShowNotification";

import QuestionCard from "../components/QuestionCard";
import EditQuizMetadata from "../components/EditQuizMetadata";
import GenerateQuestionModal from "../components/GenerateQuestionModal";

/* =========================
   STATE
========================= */
const initialState = {
  metadata: {
    name: "",
    description: "",
    groupIds: [],
    instant_result: true,
    status: "draft",
  },
  questions: [],
};

/* =========================
   REDUCER
========================= */
function reducer(state, action) {
  switch (action.type) {
    case "SET_QUIZ":
      return {
        ...state,
        metadata: {
          name: action.payload.name,
          description: action.payload.description,
          groupIds: action.payload.groupIds,
          instant_result: action.payload.instant_result,
          status: action.payload.status,
        },
        questions: action.payload.questions,
      };

    case "SET_METADATA":
      return { ...state, metadata: { ...state.metadata, ...action.payload } };

    case "ADD_QUESTION":
      return {
        ...state,
        questions: [
          ...state.questions,
          {
            _id: undefined, // Let MongoDB generate a valid ObjectId
            content: "",
            options: [
              { _id: undefined, content: "", is_correct: true },
              { _id: undefined, content: "", is_correct: false },
            ],
          },
        ],
      };

    case "DELETE_QUESTION":
      return {
        ...state,
        questions: state.questions.filter((q) => q._id !== action.payload),
      };

    case "SYNC_QUESTION":
      return {
        ...state,
        questions: state.questions.map((q) =>
          q._id === action.payload._id ? action.payload : q,
        ),
      };

    case "SET_QUESTIONS":
      return {
        ...state,
        questions: action.payload,
      };

    default:
      return state;
  }
}

/* =========================
   MAIN PAGE
========================= */
export default function EditQuizPage() {
  const [state, dispatch] = useReducer(reducer, initialState);
  const [groupsData, setGroupsData] = useState([]);
  const [loading, setLoading] = useState(true);

  const [generateOpen, setGenerateOpen] = useState(false);
  const [topics, setTopics] = useState("");
  const [numQuestions, setNumQuestions] = useState(5);

  const { quizId } = useParams();
  const navigate = useNavigate();

  /* =========================
     LOAD DATA
  ========================= */
  useEffect(() => {
    const load = async () => {
      try {
        const quiz = await fetchQuizByIdForEdit(quizId);
        const groups = await fetchGroups({ role: "admin" });

        setGroupsData(
          groups.data.map((g) => ({
            value: g._id,
            label: g.name,
          })),
        );

        dispatch({
          type: "SET_QUIZ",
          payload: {
            name: quiz.name || "",
            description: quiz.description || "",
            groupIds: quiz.groups || [],
            instant_result: quiz.instant_result ?? true,
            status: quiz.status || "draft",
            questions: quiz.questions || [],
          },
        });
      } catch (err) {
        ShowErrorNotification(err);
      } finally {
        setLoading(false);
      }
    };

    load();
  }, [quizId]);

  /* =========================
     ACTIONS
  ========================= */
  const addQuestion = useCallback(() => {
    dispatch({ type: "ADD_QUESTION" });
  }, []);

  const handleGenerateQuestions = useCallback(async () => {
    try {
      setLoading(true);

      const res = await generateQuestions(topics, numQuestions);

      const newQuestions = (res?.questions || []).map((q) => ({
        ...q,
        _id: undefined,
        options: q.options.map((o) => ({ ...o, _id: undefined })),
      }));

      dispatch({
        type: "SET_QUIZ",
        payload: {
          ...state.metadata,
          questions: [...state.questions, ...newQuestions],
        },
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
  }, [topics, numQuestions, quizId, state.questions]);

  const saveQuiz = useCallback(async () => {
    try {
      const payload = {
        ...state.metadata,
        questions: state.questions.map((q) => ({
          ...q,
          _id:
            q._id && typeof q._id === "string" && q._id.length === 24
              ? q._id
              : undefined,
          options: q.options.map((o) => ({
            ...o,
            _id:
              o._id && typeof o._id === "string" && o._id.length === 24
                ? o._id
                : undefined,
          })),
        })),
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
      await saveQuiz();
      await publishQuiz(quizId);
      navigate("/quiz");
    } catch (err) {
      ShowErrorNotification(err);
    }
  }, [saveQuiz, quizId, navigate]);

  /* =========================
     UI
  ========================= */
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
      />

      <Group justify="space-between" mb="lg">
        <Group>
          <ActionIcon variant="subtle" onClick={() => navigate("/quiz")}>
            <IconArrowLeft size={20} />
          </ActionIcon>
          <Title order={2}>Edit Quiz</Title>
        </Group>

        <Group>
          <Button
            variant="outline"
            color="blue"
            leftSection={<IconRocket size={18} />}
            onClick={handlePublish}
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
      </Group>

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
            <QuestionCard
              key={q._id || index}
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
