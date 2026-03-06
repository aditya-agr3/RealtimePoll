import { Router } from "express";
import { PollController } from "../controllers/pollController";

export const createPollRouter = (pollController: PollController): Router => {
  const router = Router();
  router.get("/state", pollController.getState);
  router.get("/history", pollController.getHistory);
  router.post("/", pollController.createPoll);
  return router;
};
