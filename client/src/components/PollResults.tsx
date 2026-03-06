import type { Poll } from "../types/poll";

interface Props {
  poll: Poll;
}

export const PollResults = ({ poll }: Props) => (
  <div className="card">
    <h3>{poll.question}</h3>
    <p className="muted">Live results</p>
    <div className="stack">
      {poll.options.map((option) => {
        const percent = poll.totalVotes ? Math.round((option.votes / poll.totalVotes) * 100) : 0;
        return (
          <div key={option.optionId}>
            <div className="result-head">
              <span>{option.text}</span>
              <span>
                {percent}% ({option.votes})
              </span>
            </div>
            <div className="bar">
              <div className="bar-fill" style={{ width: `${percent}%` }} />
            </div>
          </div>
        );
      })}
    </div>
  </div>
);
