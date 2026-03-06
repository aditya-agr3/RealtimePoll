export type Role = "teacher" | "student";

export interface PollOption {
  optionId: string;
  text: string;
  votes: number;
}

export interface Poll {
  id: string;
  question: string;
  options: PollOption[];
  durationSeconds: number;
  startedAt: string;
  endsAt: string;
  remainingSeconds: number;
  status: "active" | "completed";
  totalVotes: number;
  hasAnswered?: boolean;
}
