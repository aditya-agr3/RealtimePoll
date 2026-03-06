import type { Poll } from "../types/poll";

const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:4000";

const assertOk = async (response: Response): Promise<void> => {
  if (response.ok) return;
  const body = (await response.json().catch(() => ({ message: "Request failed." }))) as { message?: string };
  throw new Error(body.message ?? "Request failed.");
};

export const pollApi = {
  async fetchState(sessionId?: string): Promise<{ activePoll: Poll | null }> {
    const url = new URL(`${API_URL}/api/polls/state`);
    if (sessionId) {
      url.searchParams.set("sessionId", sessionId);
    }
    const response = await fetch(url.toString());
    await assertOk(response);
    return (await response.json()) as { activePoll: Poll | null };
  },

  async fetchHistory(): Promise<{ polls: Poll[] }> {
    const response = await fetch(`${API_URL}/api/polls/history`);
    await assertOk(response);
    return (await response.json()) as { polls: Poll[] };
  },

  async createPoll(payload: {
    question: string;
    options: string[];
    durationSeconds: number;
    teacherName?: string;
    expectedRespondentIds?: string[];
  }): Promise<{ poll: Poll }> {
    const response = await fetch(`${API_URL}/api/polls`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    await assertOk(response);
    return (await response.json()) as { poll: Poll };
  },

  socketUrl: API_URL
};
