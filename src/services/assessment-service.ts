import { queryDb } from "../db/db.helper";

export const assessmentService = {
  // get all assessments straight from DB
  getAllAssessments: async () => {
    const sql = "SELECT * FROM Assessment;";
    const results = await queryDb(sql);
    return results;
  },

  // get all assessment ELRs
  getAllAssessmentElrs: async () => {
    const sql = "SELECT * FROM AssessmentElr;";
    const results = await queryDb(sql);
    return results;
  },

  // get a specific assessment by project & assessment id
  getProjectAssessment: async (projectId: number, assessmentId: number) => {
    const sql = `SELECT * FROM Assessment WHERE projectId = ${projectId} AND assessmentId = ${assessmentId};`;
    const results = await queryDb(sql);
    return results;
  },

  // main function to build the full assessment results for UI
  async getAssessmentResults(projectId: number, assessmentId: number) {
    // fetch all ELRs for this assessment, sorted by sortOrder
    const elrSql = `SELECT * FROM AssessmentELR WHERE assessmentId = ${assessmentId} ORDER BY sortOrder;`;
    const assessmentElrs = (await queryDb(elrSql)) as any[];

    // if no ELRs, get out early
    if (assessmentElrs.length === 0) return [];

    // grab all job IDs from the ELRs
    const jobIds = assessmentElrs.map(elr => elr.jobId);
    const jobResultsSql = `SELECT * FROM JobResult WHERE jobId IN (${jobIds.join(",")});`;
    const jobResults = (await queryDb(jobResultsSql)) as any[];

    // fetch subdivisions for each ELR (avoid dup queries)
    const subdivisions: { [code: string]: any } = {};
    for (const elr of assessmentElrs) {
      const code = elr.elr.split("-")[0];
      if (!subdivisions[code]) {
        const sql = `SELECT * FROM SubDivision WHERE code = '${code}';`;
        const result = (await queryDb(sql)) as any[];
        subdivisions[code] = result[0];
      }
    }

    // start building results in the right order
    const results: any[] = [];
    let idCounter = 1;

    // loop over each ELR to create group & data rows
    for (const elr of assessmentElrs) {
      const code = elr.elr.split("-")[0];
      const subDivision = subdivisions[code].name;
      const milepost = elr.elr.split("-")[1] || elr.trackCode || "";

      // push the group row first
      results.push({
        type: "group",
        subDivision,
        milepost,
        displayName: `${subDivision} - ${milepost}`,
      });

      // get all job results for this ELR
      const elrJobResults = jobResults.filter(jr => jr.jobId === elr.jobId);

      // group the job results by trackCode
      const groups: { [trackCode: string]: any[] } = {};
      for (const jr of elrJobResults) {
        const key = jr.trackCode || "ALL";
        if (!groups[key]) groups[key] = [];
        groups[key].push(jr);
      }

      // figure out the final order of tracks
      const codes = Object.keys(groups);

      // numeric track codes first
      const numeric = codes
        .filter(c => /^\d+$/.test(c))
        .sort((a, b) => Number(a) - Number(b));

      // then alpha codes
      const nonNumeric = codes
        .filter(c => !numeric.includes(c))
        .sort();

      const trackOrder = [...numeric, ...nonNumeric];

      // loop over each track in the right order
      for (const trackCode of trackOrder) {
        const groupResults = groups[trackCode];
        if (!groupResults) continue;

        // figure worst-case clearance for this track
        const clearancePriority = ["Prohibit", "10mph", "Clear"];
        let clearanceCategory = "Clear";
        for (const cat of clearancePriority) {
          if (groupResults.some(r => r.category === cat)) {
            clearanceCategory = cat;
            break;
          }
        }

        // sum structures
        const structures = groupResults.reduce(
          (sum, r) => sum + (r.count || 0),
          0
        );

        // sum prohibited counts
        const prohibited = groupResults
          .filter(r => r.category === "Prohibit")
          .reduce((sum, r) => sum + (r.count || 0), 0);

        // convert meters to miles, rounded 2 decimals
        const mileageRange = {
          from: Number((elr.startMetres / 1609.34).toFixed(2)),
          to: Number((elr.endMetres / 1609.34).toFixed(2)),
        };

        // push the data row
        results.push({
          type: "data",
          milepost,
          subDivision,
          mileageRange,
          id: idCounter++,
          trackCode,
          structures,
          clearanceCategory,
          prohibited,
        });

        // special case: if no structures for a track, add ALL row
        if (structures === 0 && trackCode !== "ALL") {
          results.push({
            type: "data",
            milepost,
            subDivision,
            mileageRange,
            id: idCounter++,
            trackCode: "ALL",
            structures: 0,
            clearanceCategory: "Clear",
            prohibited: 0,
          });
        }
      }

      // if no job results at all, still push an ALL row
      if (elrJobResults.length === 0) {
        const mileageRange = {
          from: Number((elr.startMetres / 1609.34).toFixed(2)),
          to: Number((elr.endMetres / 1609.34).toFixed(2)),
        };

        results.push({
          type: "data",
          milepost,
          subDivision,
          mileageRange,
          id: idCounter++,
          trackCode: "ALL",
          structures: 0,
          clearanceCategory: "Clear",
          prohibited: 0,
        });
      }
    }

    // log results for debugging
    console.log("Assessment Results:", JSON.stringify(results, null, 2));

    // done building all group + data rows, return em
    return results;
  },
};

/*
Summary of getAssessmentResults:
Pulls all ELRs for the assessment, grabs their job results, fetches subdivisions,
groups results by track, calculates worst-case clearance, sums structures and prohibited,
builds the final array with group rows and data rows in the right order, including ALL rows
as per business rules. Returns full list ready for UI display.
*/