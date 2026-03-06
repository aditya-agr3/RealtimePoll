import { useMemo, useState } from "react";
import type { Poll } from "../types/poll";
import { PollResults } from "./PollResults";

interface Props {
  activePoll: Poll | null;
  pollHistory: Poll[];
  participantsCount: number;
  onCreatePoll: (payload: { question: string; options: string[]; durationSeconds: number }) => void;
}

export const TeacherPanel = ({ activePoll, pollHistory, participantsCount, onCreatePoll }: Props) => {
  const [question, setQuestion] = useState("");
  const [options, setOptions] = useState(["", ""]);
  const [durationSeconds, setDurationSeconds] = useState(60);

  const canCreate = useMemo(
    () => !activePoll && question.trim().length >= 5 && options.every((opt) => opt.trim().length > 0),
    [activePoll, options, question]
  );

  return (
    <div className="layout">
      <section className="card">
        <h2>Teacher Dashboard</h2>
        <p className="muted">Connected students: {participantsCount}</p>
        <input value={question} onChange={(e) => setQuestion(e.target.value)} placeholder="Type your question" />
        {options.map((option, index) => (
          <input
            key={index}
            value={option}
            onChange={(e) => {
              const copy = [...options];
              copy[index] = e.target.value;
              setOptions(copy);
            }}
            placeholder={`Option ${index + 1}`}
          />
        ))}
        <div className="row">
          <button onClick={() => setOptions([...options, ""])} disabled={options.length >= 6}>
            Add option
          </button>
          <input
            type="number"
            value={durationSeconds}
            min={10}
            max={60}
            onChange={(e) => setDurationSeconds(Math.max(10, Math.min(60, Number(e.target.value) || 60)))}
          />
        </div>
        <button
          className="primary"
          disabled={!canCreate}
          onClick={() => onCreatePoll({ question: question.trim(), options: options.map((o) => o.trim()), durationSeconds })}
        >
          Create poll
        </button>
      </section>

      {activePoll && <PollResults poll={activePoll} />}

      <section className="card">
        <h3>Poll History</h3>
        <div className="history">
          {pollHistory.length === 0 && <p className="muted">No previous polls available.</p>}
          {pollHistory.map((poll) => (
            <div className="history-item" key={poll.id}>
              <strong>{poll.question}</strong>
              <p className="muted">
                {new Date(poll.startedAt).toLocaleTimeString()} - {poll.totalVotes} vote(s)
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
