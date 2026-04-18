import React, { useEffect, useState } from "react";
import { Button, Group, Stack, Title, Divider, Container } from "@mantine/core";
import { IconDeviceFloppy, IconRocket } from "@tabler/icons-react";
import { useParams, useNavigate } from "react-router-dom";
import { fetchQuizById, updateQuiz, fetchQuizByIdForEdit } from "../api";
import { fetchGroups } from "../../group/api";
import ShowNotification from "../../../components/ui/ShowNotification";
import LoadingState from "../../../components/ui/LoadingState";
import EditQuizMetadata from "../components/EditQuizMetadata";
import EditQuizQuestions from "../components/EditQuizQuestions";
import GenerateQuestionModal from "../components/GenerateQuestionModal";
import ConfirmDialog from "../../../components/ui/ConfirmDialog";
import ShowValidationError from "../../../components/ui/ShowValidationError";

export default function EditQuiz() {
  const { quizId } = useParams();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [groupsData, setGroupsData] = useState([]);
  const [quizDetails, setQuizDetails] = useState({});
  const [questions, setQuestions] = useState([]);
  const [modalOpened, setModalOpened] = useState(false);
  const [publishModalOpened, setPublishModalOpened] = useState(false);

  useEffect(() => {
    const getQuizData = async () => {
      try {
        // Fetch groups for the MultiSelect
        const { data: adminGroups } = await fetchGroups({ role: "admin" });
        let formattedGroups = [];
        if (adminGroups) {
          formattedGroups = adminGroups.map((g) => ({
            value: g._id,
            label: g.name,
          }));
        }
        setGroupsData(formattedGroups);

        const data = await fetchQuizByIdForEdit(quizId);
        const quizGroupIds =
          formattedGroups
            .filter((g) => data.groups?.includes(g.value))
            .map((g) => g.value) || [];

        setQuizDetails({
          title: data.name || "",
          description: data.description || "",
          status: data.status || "draft",
          instant_result: data.instant_result ?? true,
          groupIds: quizGroupIds,
        });
        setQuestions(data.questions || []);
      } catch (errors) {
        ShowNotification({
          title: "Error",
          message: "Failed to fetch quiz data",
          type: "error",
        });
      } finally {
        setLoading(false);
      }
    };
    getQuizData();
  }, []);

  const handleSave = async () => {
    setLoading(true);
    try {
      const payload = {
        name: quizDetails.title,
        description: quizDetails.description,
        status: quizDetails.status,
        instant_result: quizDetails.instant_result,
        groupIds: quizDetails.groupIds,
        questions: questions,
      };
      await updateQuiz(quizId, payload);
      ShowNotification({
        title: "Success",
        message: "Quiz updated successfully",
        type: "success",
      });
    } catch (errors) {
      ShowValidationError(errors);
    } finally {
      setLoading(false);
    }
  };

  const handlePublish = async () => {
    setLoading(true);
    try {
      const payload = {
        name: quizDetails.title,
        description: quizDetails.description,
        status: quizDetails.status,
        instant_result: quizDetails.instant_result,
        groupIds: quizDetails.groupIds,
        questions: questions,
      };
      await updateQuiz(quizId, payload);
      ShowNotification({
        title: "Success",
        message: "Quiz updated successfully",
        type: "success",
      });
    } catch (errors) {
      let errorMessage = errors.message || "An error occurred";
      if (error.errors) {
        errorMessage = error.response.data.errors
          .map((err) => {
            const path = err.path || "";
            // Translate questions[i].content -> Question i+1
            // Translate questions[i].options[j].content -> Question i+1, Option j+1
            const translatedPath = path
              .replace(
                /questions\[(\d+)\]\.options\[(\d+)\]/,
                (_, q, o) =>
                  `Question ${parseInt(q) + 1}, Option ${parseInt(o) + 1}`,
              )
              .replace(
                /questions\[(\d+)\]/,
                (_, q) => `Question ${parseInt(q) + 1}`,
              );

            return `${translatedPath}: ${err.msg}`;
          })
          .join("\n");
      }

      ShowNotification({
        title: "Update Failed",
        message: errorMessage,
        type: "error",
      });
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <LoadingState />;

  return (
    <Container size="md" py="xl">
      <ConfirmDialog
        opened={publishModalOpened}
        onClose={() => setPublishModalOpened(false)}
        onConfirm={handlePublish}
        title="Publish Quiz"
        message="You cannot edit the quiz after publishing. Are you sure you want to publish this quiz?"
      />
      <GenerateQuestionModal
        opened={modalOpened}
        onClose={() => setModalOpened(false)}
        questions={questions}
        setQuestions={setQuestions}
        loading={loading}
        setLoading={setLoading}
      />
      <Stack gap="xl">
        <Group justify="space-between">
          <Title order={2}>Edit Quiz</Title>
          <Group>
            <Button
              leftSection={<IconRocket size={18} />}
              onClick={() => {
                setPublishModalOpened(true);
              }}
              variant="outline"
              loading={loading}
            >
              Publish Quiz
            </Button>{" "}
            <Button
              leftSection={<IconDeviceFloppy size={18} />}
              onClick={handleSave}
              loading={loading}
            >
              Save Changes
            </Button>
          </Group>
        </Group>

        <EditQuizMetadata
          quizDetails={quizDetails}
          setQuizDetails={setQuizDetails}
          groupsData={groupsData}
        />

        <Button onClick={() => setModalOpened(true)} variant="outline">
          Generate Questions with AI
        </Button>
        <Divider label="Questions" labelPosition="center" />

        <EditQuizQuestions questions={questions} setQuestions={setQuestions} />
      </Stack>
    </Container>
  );
}
