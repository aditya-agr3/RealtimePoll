import { NameGate } from "./components/NameGate";
import { RolePicker } from "./components/RolePicker";
import { StudentPanel } from "./components/StudentPanel";
import { TeacherPanel } from "./components/TeacherPanel";
import { usePollState } from "./hooks/usePollState";
import { usePollTimer } from "./hooks/usePollTimer";
import { useSessionIdentity } from "./hooks/useSessionIdentity";
import { useSocket } from "./hooks/useSocket";

const LivePollApp = ({
  role,
  name,
  sessionId
}: {
  role: "teacher" | "student";
  name: string;
  sessionId: string;
}) => {
  const { socket, connected } = useSocket(true);
  const pollState = usePollState({ socket, role, name, sessionId });
  const remainingSeconds = usePollTimer(pollState.activePoll?.endsAt, pollState.activePoll?.remainingSeconds);

  return (
    <main className="container">
      <header className="header">
        <div>
          <h1>Live Polling</h1>
          <p className="muted">
            Logged in as {name} ({role})
          </p>
        </div>
        <span className={connected ? "status connected" : "status"}>{connected ? "Connected" : "Disconnected"}</span>
      </header>

      {pollState.error && (
        <div className="alert" role="alert" onClick={pollState.clearError}>
          {pollState.error}
        </div>
      )}

      {role === "teacher" ? (
        <TeacherPanel
          activePoll={pollState.activePoll}
          pollHistory={pollState.pollHistory}
          participantsCount={pollState.participantsCount}
          onCreatePoll={pollState.createPoll}
        />
      ) : (
        <StudentPanel
          activePoll={pollState.activePoll}
          remainingSeconds={remainingSeconds}
          submittingVote={pollState.submittingVote}
          onVote={pollState.submitVote}
        />
      )}
    </main>
  );
};

const App = () => {
  const { sessionId, role, name, saveName, setRole } = useSessionIdentity();

  if (!role) {
    return (
      <main className="container">
        <RolePicker onPick={setRole} />
      </main>
    );
  }

  if (!name) {
    return (
      <main className="container">
        <NameGate role={role} onSubmit={saveName} />
      </main>
    );
  }

  return <LivePollApp role={role} name={name} sessionId={sessionId} />;
};

export default App;
