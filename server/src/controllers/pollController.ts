import type { Request, Response } from "express";
import { z } from "zod";
import { PollService } from "../services/pollService";

const createPollRequestSchema = z.object({
  question: z.string(),
  options: z.array(z.string()),
  durationSeconds: z.number().int(),
  teacherName: z.string().optional(),
  expectedRespondentIds: z.array(z.string()).optional()
});

const stateQuerySchema = z.object({
  sessionId: z.string().optional()
});

export class PollController {
  constructor(private readonly pollService: PollService) {}

  createPoll = async (req: Request, res: Response): Promise<void> => {
    try {
      const parsed = createPollRequestSchema.parse(req.body);
      const poll = await this.pollService.createPoll({
        ...parsed,
        expectedRespondentIds: parsed.expectedRespondentIds ?? []
      });
      res.status(201).json({ poll });
    } catch (error) {
      const message = error instanceof Error ? error.message : "Failed to create poll.";
      res.status(400).json({ message });
    }
  };

  getHistory = async (_req: Request, res: Response): Promise<void> => {
    try {
      const polls = await this.pollService.getPollHistory();
      res.json({ polls });
    } catch {
      res.status(503).json({ message: "Could not fetch poll history." });
    }
  };

  getState = async (req: Request, res: Response): Promise<void> => {
    try {
      const { sessionId } = stateQuerySchema.parse(req.query);
      const activePoll = await this.pollService.getActivePoll();
      const hasAnswered =
        activePoll && sessionId ? await this.pollService.getStudentVote(activePoll.id, sessionId) : false;
      res.json({ activePoll: activePoll ? { ...activePoll, hasAnswered } : null });
    } catch {
      res.status(503).json({ message: "Could not fetch poll state." });
    }
  };
}
