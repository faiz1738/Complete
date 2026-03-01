import { queryDb } from "../db/db.helper";

export const assetService = {
  getAllSubDivisions: async () => {
    const sql = "SELECT * FROM SubDivision;";
    const results = await queryDb(sql);
    return results;
  },
};
