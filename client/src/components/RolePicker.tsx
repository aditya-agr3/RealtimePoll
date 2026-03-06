import { useState } from "react";
import type { Role } from "../types/poll";

interface Props {
  onPick: (role: Role) => void;
}

export const RolePicker = ({ onPick }: Props) => {
  const [selectedRole, setSelectedRole] = useState<Role>("student");

  return (
    <div className="card role-card">
      <span className="pill">Intervue Poll</span>
      <h1>Welcome to the Live Polling System</h1>
      <p className="muted">Please select the role that best describes you to begin using the live polling system.</p>
      <div className="role-grid">
        <button
          className={`role-option ${selectedRole === "student" ? "selected" : ""}`}
          onClick={() => setSelectedRole("student")}
        >
          <strong>I'm a Student</strong>
          <span>Lorem Ipsum is simply dummy text of the printing and typesetting industry</span>
        </button>
        <button
          className={`role-option ${selectedRole === "teacher" ? "selected" : ""}`}
          onClick={() => setSelectedRole("teacher")}
        >
          <strong>I'm a Teacher</strong>
          <span>Submit answers and view live poll results in real-time.</span>
        </button>
      </div>
      <div className="role-actions">
        <button onClick={() => onPick(selectedRole)} className="primary">
          Continue
        </button>
      </div>
    </div>
  );
};
