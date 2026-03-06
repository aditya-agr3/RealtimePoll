import { useMemo, useState } from "react";
import type { Role } from "../types/poll";

const TAB_ID_KEY = "live-poll-tab-id";
const ROLE_KEY = "live-poll-role";

const randomId = (): string => crypto.randomUUID();

export const useSessionIdentity = () => {
  const sessionId = useMemo(() => {
    const existing = sessionStorage.getItem(TAB_ID_KEY);
    if (existing) return existing;
    const id = randomId();
    sessionStorage.setItem(TAB_ID_KEY, id);
    return id;
  }, []);

  const [role, setRoleState] = useState<Role | null>(() => {
    const persisted = sessionStorage.getItem(ROLE_KEY);
    if (persisted === "teacher" || persisted === "student") {
      return persisted;
    }
    return null;
  });

  const [name, setName] = useState<string>(() => {
    if (!role) return "";
    return sessionStorage.getItem(`live-poll-name-${role}`) ?? "";
  });

  const setRole = (nextRole: Role) => {
    sessionStorage.setItem(ROLE_KEY, nextRole);
    setRoleState(nextRole);
    setName(sessionStorage.getItem(`live-poll-name-${nextRole}`) ?? "");
  };

  const saveName = (nextName: string) => {
    if (!role) return;
    sessionStorage.setItem(`live-poll-name-${role}`, nextName);
    setName(nextName);
  };

  return {
    sessionId,
    role,
    name,
    setRole,
    saveName
  };
};
