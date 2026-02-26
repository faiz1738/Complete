import { queryDb } from "../db/db.helper";

export const assessmentService = {
  getAllAssessments: async () => {
    const sql = "SELECT * FROM Assessment;";
    const results = await queryDb(sql);
    return results;
  },

  getAllAssessmentElrs: async () => {
    const sql = "SELECT * FROM AssessmentElr;";
    const results = await queryDb(sql);
    return results;
  },
};
