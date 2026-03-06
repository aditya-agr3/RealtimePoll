export interface PollOption {
  optionId: string;
  text: string;
  votes: number;
}

export interface PollSnapshot {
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

export interface CreatePollInput {
  question: string;
  options: string[];
  durationSeconds: number;
  teacherName?: string;
  expectedRespondentIds: string[];
}
