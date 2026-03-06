import { randomUUID } from "crypto";
import mongoose from "mongoose";
import { z } from "zod";
import { PollModel, type PollDocument } from "../models/Poll";
import { VoteModel } from "../models/Vote";
import type { CreatePollInput, PollSnapshot } from "../types/poll";

const createPollSchema = z.object({
  question: z.string().trim().min(5).max(240),
  options: z.array(z.string().trim().min(1).max(120)).min(2).max(6),
  durationSeconds: z.number().int().min(10).max(60),
  teacherName: z.string().trim().min(1).max(80).optional(),
  expectedRespondentIds: z.array(z.string()).default([])
});

export class PollService {
  async finalizeExpiredPollIfNeeded(): Promise<void> {
    const activePoll = await PollModel.findOne({ status: "active" }).sort({ startedAt: -1 });
    if (!activePoll) return;

    if (activePoll.endsAt.getTime() <= Date.now()) {
      await PollModel.updateOne(
        { _id: activePoll._id },
        { $set: { status: "completed", allExpectedAnswered: false } }
      );
    }
  }

  async getActivePoll(sessionId?: string): Promise<PollSnapshot | null> {
    await this.finalizeExpiredPollIfNeeded();
    const poll = await PollModel.findOne({ status: "active" }).sort({ startedAt: -1 });
    if (!poll) return null;

    return this.toSnapshot(poll);
  }

  async getPollHistory(): Promise<PollSnapshot[]> {
    await this.finalizeExpiredPollIfNeeded();
    const polls = await PollModel.find({ status: "completed" }).sort({ createdAt: -1 }).limit(20);
    return polls.map((poll) => this.toSnapshot(poll));
  }

  async getLatestCompletedPoll(): Promise<PollSnapshot | null> {
    await this.finalizeExpiredPollIfNeeded();
    const poll = await PollModel.findOne({ status: "completed" }).sort({ endsAt: -1 });
    return poll ? this.toSnapshot(poll) : null;
  }

  async createPoll(input: CreatePollInput): Promise<PollSnapshot> {
    await this.finalizeExpiredPollIfNeeded();

    const parsed = createPollSchema.parse(input);
    const existingActive = await PollModel.findOne({ status: "active" });
    if (existingActive) {
      throw new Error("An active poll already exists.");
    }

    const now = new Date();
    const endsAt = new Date(now.getTime() + parsed.durationSeconds * 1000);
    const options = parsed.options.map((text) => ({ optionId: randomUUID(), text, votes: 0 }));
    const expectedRespondentIds = [...new Set(parsed.expectedRespondentIds)];

    const created = await PollModel.create({
      question: parsed.question,
      options,
      durationSeconds: parsed.durationSeconds,
      startedAt: now,
      endsAt,
      status: "active",
      expectedRespondentIds,
      createdBy: parsed.teacherName ?? "Teacher"
    });

    return this.toSnapshot(created);
  }

  async submitVote(params: {
    pollId: string;
    optionId: string;
    studentName: string;
    studentSessionId: string;
  }): Promise<PollSnapshot> {
    await this.finalizeExpiredPollIfNeeded();

    const { pollId, optionId, studentName, studentSessionId } = params;
    const poll = await PollModel.findById(pollId);
    if (!poll || poll.status !== "active") {
      throw new Error("The poll is no longer active.");
    }
    if (poll.endsAt.getTime() <= Date.now()) {
      await PollModel.updateOne({ _id: poll._id }, { $set: { status: "completed", allExpectedAnswered: false } });
      throw new Error("Time is up. The poll has been closed.");
    }

    const optionExists = poll.options.some((option) => option.optionId === optionId);
    if (!optionExists) {
      throw new Error("Invalid option selected.");
    }

    const session = await mongoose.startSession();
    try {
      session.startTransaction();
      const existingVote = await VoteModel.findOne({ pollId: poll._id, studentSessionId }).session(session);
      if (existingVote) {
        throw new Error("You have already voted in this poll.");
      }

      await VoteModel.create(
        [{ pollId: poll._id, optionId, studentName, studentSessionId, submittedAt: new Date() }],
        { session }
      );
      await PollModel.updateOne({ _id: poll._id, "options.optionId": optionId }, { $inc: { "options.$.votes": 1 } }, { session });

      const totalVotes = await VoteModel.countDocuments({ pollId: poll._id }).session(session);
      const expected = poll.expectedRespondentIds.length;
      if (expected > 0 && totalVotes >= expected) {
        await PollModel.updateOne(
          { _id: poll._id },
          { $set: { status: "completed", allExpectedAnswered: true } },
          { session }
        );
      }

      await session.commitTransaction();
    } catch (error) {
      await session.abortTransaction();
      throw error;
    } finally {
      await session.endSession();
    }

    const refreshed = await PollModel.findById(poll._id);
    if (!refreshed) {
      throw new Error("Poll could not be refreshed.");
    }
    return this.toSnapshot(refreshed);
  }

  async getStudentVote(pollId: string, studentSessionId: string): Promise<boolean> {
    const vote = await VoteModel.findOne({ pollId, studentSessionId });
    return Boolean(vote);
  }

  private toSnapshot(poll: PollDocument): PollSnapshot {
    const totalVotes = poll.options.reduce((sum, option) => sum + option.votes, 0);
    const remainingSeconds = Math.max(0, Math.ceil((poll.endsAt.getTime() - Date.now()) / 1000));

    return {
      id: poll._id.toString(),
      question: poll.question,
      options: poll.options.map((option) => ({
        optionId: option.optionId,
        text: option.text,
        votes: option.votes
      })),
      durationSeconds: poll.durationSeconds,
      startedAt: poll.startedAt.toISOString(),
      endsAt: poll.endsAt.toISOString(),
      remainingSeconds,
      status: poll.status,
      totalVotes
    };
  }
}
