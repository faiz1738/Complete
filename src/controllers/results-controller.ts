import { assessmentService } from "../services/assessment-service";
import Results91253 from "../../prisma/test-data/91253/response.json";
import Results91420 from "../../prisma/test-data/91420/response.json";
import Results91283 from "../../prisma/test-data/91283/response.json";

export const resultsController = {
  getAssessmentResults: async function (
    projectId: number,
    assessmentId: number
  ) {
    //replace this code
    return resultsController.getMockedAssessmentResults(
      projectId,
      assessmentId
    );
  },
  getMockedAssessmentResults: (projectId: number, assessmentId: number) => {
    switch (true) {
      case projectId === 119364 && assessmentId === 91253:
        return Results91253;
      case projectId === 119367 && assessmentId === 91283:
        return Results91283;
      case projectId === 119364 && assessmentId === 91420:
        return Results91420;
      default:
        throw new Error(
          "No mocked results for the given projectId and assessmentId"
        );
    }
  },
};
