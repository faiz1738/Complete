import { queryDb } from "../db/db.helper";

export const assessmentJobService = {
  getAllAssessmentJobs: async () => {
    const sql = "SELECT * FROM JobResult;";
    const results = await queryDb(sql);
    return results;
  },
};
