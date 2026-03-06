import type { Server, Socket } from "socket.io";
import { PollService } from "../services/pollService";

type Role = "teacher" | "student";

interface Participant {
  role: Role;
  name: string;
  socketId: string;
}

interface JoinPayload {
  role: Role;
  name: string;
  sessionId: string;
}

interface CreatePollPayload {
  question: string;
  options: string[];
  durationSeconds: number;
  teacherName?: string;
}

interface SubmitVotePayload {
  pollId: string;
  optionId: string;
  studentName: string;
  sessionId: string;
}

export class PollSocketHandler {
  private readonly pollService = new PollService();
  private readonly participants = new Map<string, Participant>();
  private lastActivePollId: string | null = null;
  private tickerStarted = false;

  register(io: Server): void {
    io.on("connection", (socket) => this.onConnection(io, socket));
    if (!this.tickerStarted) {
      this.startTicker(io);
      this.tickerStarted = true;
    }
  }

  private onConnection(io: Server, socket: Socket): void {
    socket.on("presence:join", async (payload: JoinPayload) => {
      if (!payload?.sessionId || !payload?.role || !payload?.name) {
        socket.emit("error:message", { message: "Invalid join payload." });
        return;
      }

      this.participants.set(payload.sessionId, {
        role: payload.role,
        name: payload.name,
        socketId: socket.id
      });

      socket.data.sessionId = payload.sessionId;
      socket.data.role = payload.role;
      socket.join(payload.role);

      const activePoll = await this.pollService.getActivePoll();
      const hasAnswered =
        activePoll && payload.role === "student"
          ? await this.pollService.getStudentVote(activePoll.id, payload.sessionId)
          : false;

      socket.emit("poll:state", { activePoll: activePoll ? { ...activePoll, hasAnswered } : null });
      io.to("teacher").emit("participants:count", { count: this.getConnectedStudents().length });
    });

    socket.on("poll:create", async (payload: CreatePollPayload) => {
      try {
        const expectedRespondentIds = this.getConnectedStudents().map((item) => item.sessionId);
        const poll = await this.pollService.createPoll({
          question: payload.question,
          options: payload.options,
          durationSeconds: payload.durationSeconds,
          teacherName: payload.teacherName,
          expectedRespondentIds
        });
        io.emit("poll:created", { poll });
      } catch (error) {
        socket.emit("error:message", { message: this.errorMessage(error, "Poll creation failed.") });
      }
    });

    socket.on("poll:submit-vote", async (payload: SubmitVotePayload) => {
      try {
        const updatedPoll = await this.pollService.submitVote({
          pollId: payload.pollId,
          optionId: payload.optionId,
          studentName: payload.studentName,
          studentSessionId: payload.sessionId
        });

        io.emit("poll:updated", { poll: updatedPoll });
        socket.emit("vote:ack", { success: true });

        if (updatedPoll.status === "completed") {
          io.emit("poll:completed", { poll: updatedPoll });
        }
      } catch (error) {
        socket.emit("error:message", { message: this.errorMessage(error, "Vote submission failed.") });
        socket.emit("vote:ack", { success: false });
      }
    });

    socket.on("disconnect", () => {
      const sessionId = socket.data.sessionId as string | undefined;
      if (sessionId) {
        const participant = this.participants.get(sessionId);
        if (participant?.socketId === socket.id) {
          this.participants.delete(sessionId);
        }
      }
      io.to("teacher").emit("participants:count", { count: this.getConnectedStudents().length });
    });
  }

  private getConnectedStudents(): Array<{ sessionId: string; name: string }> {
    return [...this.participants.entries()]
      .filter(([, participant]) => participant.role === "student")
      .map(([sessionId, participant]) => ({ sessionId, name: participant.name }));
  }

  private errorMessage(error: unknown, fallback: string): string {
    return error instanceof Error ? error.message : fallback;
  }

  private startTicker(io: Server): void {
    setInterval(async () => {
      try {
        const activePoll = await this.pollService.getActivePoll();
        if (activePoll) {
          this.lastActivePollId = activePoll.id;
          io.emit("poll:timer", { pollId: activePoll.id, remainingSeconds: activePoll.remainingSeconds });
          return;
        }

        if (this.lastActivePollId) {
          const latestCompleted = await this.pollService.getLatestCompletedPoll();
          if (latestCompleted && latestCompleted.id === this.lastActivePollId) {
            io.emit("poll:completed", { poll: latestCompleted });
          }
          this.lastActivePollId = null;
        }
      } catch {
        // keep ticker alive during temporary DB disconnects
      }
    }, 1000);
  }
}
