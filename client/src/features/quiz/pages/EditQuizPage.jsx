import React, { useEffect, useState } from "react";
import { Button, Group, Stack, Title, Divider, Container } from "@mantine/core";
import { IconDeviceFloppy } from "@tabler/icons-react";
import { useParams, useNavigate } from "react-router-dom";
import { fetchQuizById, updateQuiz, fetchQuizByIdForEdit } from "../api";
import { fetchGroups } from "../../group/api";
import ShowNotification from "../../../components/ui/ShowNotification";
import LoadingState from "../../../components/ui/LoadingState";
import EditQuizMetadata from "../components/EditQuizMetadata";
import EditQuizQuestions from "../components/EditQuizQuestions";

export default function EditQuiz() {
  const { quizId } = useParams();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [groupsData, setGroupsData] = useState([]);
  const [quizDetails, setQuizDetails] = useState({});
  const [questions, setQuestions] = useState([]);

  useEffect(() => {
    const getQuizData = async () => {
      try {
        const data = await fetchQuizByIdForEdit(quizId);
        setQuizDetails({
          title: data.name || "",
          description: data.description || "",
          status: data.status || "draft",
          instant_result: data.instant_result ?? true,
          groupIds: data.groups?.map((g) => g._id).filter(Boolean) || [],
        });
        setQuestions(data.questions || []);

        // Fetch groups for the MultiSelect
        const { groups: adminGroups } = await fetchGroups({ role: "admin" });
        if (adminGroups) {
          setGroupsData(
            adminGroups.map((g) => ({
              value: g._id,
              label: g.name,
            })),
          );
        }
      } catch (error) {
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
    } catch (error) {
      ShowNotification({
        title: "Update Failed",
        message: error.message || "An error occurred",
        type: "error",
      });
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <LoadingState />;

  return (
    <Container size="md" py="xl">
      <Stack gap="xl">
        <Group justify="space-between">
          <Title order={2}>Edit Quiz</Title>
          <Button
            leftSection={<IconDeviceFloppy size={18} />}
            onClick={handleSave}
            loading={loading}
          >
            Save Changes
          </Button>
        </Group>

        <EditQuizMetadata
          quizDetails={quizDetails}
          setQuizDetails={setQuizDetails}
          groupsData={groupsData}
        />

        <Divider label="Questions" labelPosition="center" />

        <EditQuizQuestions questions={questions} setQuestions={setQuestions} />
      </Stack>
    </Container>
  );
}
