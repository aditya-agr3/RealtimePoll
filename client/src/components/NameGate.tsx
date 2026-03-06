import { useState } from "react";
import type { Role } from "../types/poll";

interface Props {
  role: Role;
  onSubmit: (name: string) => void;
}

export const NameGate = ({ role, onSubmit }: Props) => {
  const [name, setName] = useState("");

  return (
    <div className="card">
      <h2>{role === "teacher" ? "Teacher setup" : "Student onboarding"}</h2>
      <p className="muted">Name is unique to this tab session.</p>
      <input
        value={name}
        onChange={(event) => setName(event.target.value)}
        placeholder={role === "teacher" ? "Enter teacher name" : "Enter student name"}
      />
      <button
        className="primary"
        onClick={() => onSubmit(name.trim())}
        disabled={name.trim().length < 2}
      >
        Join session
      </button>
    </div>
  );
};
