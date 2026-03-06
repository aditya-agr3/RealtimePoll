import { useCallback, useEffect, useState } from "react";
import type { Socket } from "socket.io-client";
import { pollApi } from "../lib/api";
import type { Poll, Role } from "../types/poll";

interface UsePollStateArgs {
  socket: Socket | null;
  role: Role;
  name: string;
  sessionId: string;
}

export const usePollState = ({ socket, role, name, sessionId }: UsePollStateArgs) => {
  const [activePoll, setActivePoll] = useState<Poll | null>(null);
  const [pollHistory, setPollHistory] = useState<Poll[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [participantsCount, setParticipantsCount] = useState(0);
  const [submittingVote, setSubmittingVote] = useState(false);

  const loadInitial = useCallback(async () => {
    try {
      const [state, history] = await Promise.all([pollApi.fetchState(sessionId), pollApi.fetchHistory()]);
      setActivePoll(state.activePoll);
      setPollHistory(history.polls);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load polling state.");
    }
  }, [sessionId]);

  useEffect(() => {
    loadInitial().catch(() => undefined);
  }, [loadInitial]);

  useEffect(() => {
    if (!socket || !name) return;
    socket.emit("presence:join", { role, name, sessionId });

    const onState = (payload: { activePoll: Poll | null }) => setActivePoll(payload.activePoll);
    const onCreated = (payload: { poll: Poll }) => setActivePoll(payload.poll);
    const onUpdated = (payload: { poll: Poll }) => setActivePoll((prev) => ({ ...payload.poll, hasAnswered: prev?.hasAnswered }));
    const onCompleted = (payload: { poll: Poll }) => {
      setActivePoll(payload.poll);
      loadInitial().catch(() => undefined);
    };
    const onTimer = (payload: { pollId: string; remainingSeconds: number }) => {
      setActivePoll((prev) =>
        prev && prev.id === payload.pollId ? { ...prev, remainingSeconds: payload.remainingSeconds } : prev
      );
    };
    const onParticipants = (payload: { count: number }) => setParticipantsCount(payload.count);
    const onError = (payload: { message: string }) => setError(payload.message);
    const onVoteAck = (payload: { success: boolean }) => {
      setSubmittingVote(false);
      if (!payload.success) {
        setActivePoll((prev) => (prev ? { ...prev, hasAnswered: false } : prev));
      }
    };

    socket.on("poll:state", onState);
    socket.on("poll:created", onCreated);
    socket.on("poll:updated", onUpdated);
    socket.on("poll:completed", onCompleted);
    socket.on("poll:timer", onTimer);
    socket.on("participants:count", onParticipants);
    socket.on("error:message", onError);
    socket.on("vote:ack", onVoteAck);

    return () => {
      socket.off("poll:state", onState);
      socket.off("poll:created", onCreated);
      socket.off("poll:updated", onUpdated);
      socket.off("poll:completed", onCompleted);
      socket.off("poll:timer", onTimer);
      socket.off("participants:count", onParticipants);
      socket.off("error:message", onError);
      socket.off("vote:ack", onVoteAck);
    };
  }, [loadInitial, name, role, sessionId, socket]);

  const createPoll = (payload: { question: string; options: string[]; durationSeconds: number }) => {
    if (!socket) return;
    socket.emit("poll:create", { ...payload, teacherName: name });
  };

  const submitVote = (optionId: string) => {
    if (!socket || !activePoll || role !== "student") return;
    setSubmittingVote(true);
    setActivePoll({ ...activePoll, hasAnswered: true });
    socket.emit("poll:submit-vote", {
      pollId: activePoll.id,
      optionId,
      studentName: name,
      sessionId
    });
  };

  return {
    activePoll,
    pollHistory,
    error,
    participantsCount,
    submittingVote,
    createPoll,
    submitVote,
    refresh: loadInitial,
    clearError: () => setError(null)
  };
};
