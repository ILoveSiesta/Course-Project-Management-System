import { Router, Request, Response, NextFunction } from "express";
import { authenticate } from "../middleware/auth.js";
import { getBoard } from "../services/board.service.js";

type Handler = (req: Request, res: Response) => Promise<void>;
const handle = (fn: Handler) => (req: Request, res: Response, next: NextFunction) => fn(req, res).catch(next);

export const boardRouter = Router();
boardRouter.use(authenticate);

// F-10 (FR-21): read-only progress board scoped by caller role/assignment. Query parameters are ignored.
boardRouter.get(
  "/",
  handle(async (req, res) => {
    res.json(await getBoard(req.user!));
  })
);
