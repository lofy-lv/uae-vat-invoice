import { getMonthlySummary } from '../services/statsService.js';

export const getSummary = async (req, res) => {
  res.json({ data: await getMonthlySummary(req.validatedQuery.month) });
};
