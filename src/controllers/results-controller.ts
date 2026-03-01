import { assessmentService } from "../services/assessment-service";

export const resultsController = {
  getAssessmentResults: async function (
    projectId: number,
    assessmentId: number
  ) {
    return await assessmentService.getAssessmentResults(
      projectId,
      assessmentId
    );
  },
};