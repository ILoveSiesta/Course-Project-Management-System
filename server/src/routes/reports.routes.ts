import { Router, Request, Response, NextFunction } from "express";
import { authenticate, requireRole } from "../middleware/auth.js";
import { getSummaryReport } from "../services/reports.service.js";

// F-11 (FR-22): supervisor summary report. 401 before 403; no input other than the token.
export const reportsRouter = Router();
reportsRouter.use(authenticate);

reportsRouter.get("/summary", requireRole("SUPERVISOR"), (req: Request, res: Response, next: NextFunction) => {
  getSummaryReport(req.user!)
    .then((report) => res.json(report))
    .catch(next);
});
