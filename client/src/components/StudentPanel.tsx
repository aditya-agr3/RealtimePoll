import type { Poll } from "../types/poll";
import { PollResults } from "./PollResults";

interface Props {
  activePoll: Poll | null;
  remainingSeconds: number;
  submittingVote: boolean;
  onVote: (optionId: string) => void;
}

export const StudentPanel = ({ activePoll, remainingSeconds, submittingVote, onVote }: Props) => {
  if (!activePoll) {
    return (
      <div className="card">
        <h2>Waiting room</h2>
        <p className="muted">Waiting for the teacher to launch a question.</p>
      </div>
    );
  }

  const showResults = activePoll.hasAnswered || remainingSeconds <= 0 || activePoll.status === "completed";
  if (showResults) {
    return (
      <div className="layout">
        <div className="card">
          <h2>Student View</h2>
          <p className="muted">Thanks! Your response is recorded.</p>
        </div>
        <PollResults poll={activePoll} />
      </div>
    );
  }

  return (
    <div className="card">
      <h2>{activePoll.question}</h2>
      <p className="timer">Time left: {remainingSeconds}s</p>
      <div className="stack">
        {activePoll.options.map((option) => (
          <button
            key={option.optionId}
            className="option"
            disabled={submittingVote}
            onClick={() => onVote(option.optionId)}
          >
            {option.text}
          </button>
        ))}
      </div>
    </div>
  );
};
