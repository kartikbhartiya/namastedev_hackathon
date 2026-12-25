"use client";

// Real Supabase Client
// Connected securely to the existing Eclix Database

import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";

if (!supabaseUrl || !supabaseAnonKey) {
  console.error("Missing Supabase environment variables. Please check your .env file.");
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export const GUEST_USER_ID = "guest-local-user";
const GUEST_PROFILE_KEY = "orbit_guest_profile";
const GUEST_TUTOR_PROFILE_KEY = "orbit_tutor_profile";
const GUEST_SESSIONS_KEY = "orbit_tutor_sessions";
const GUEST_INTERVIEWS_KEY = "orbit_guest_interviews";

const isGuestId = (id?: string | null) => !id || id === GUEST_USER_ID;

const readLocal = <T,>(key: string, fallback: T): T => {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
};

const writeLocal = (key: string, value: unknown) => {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (err) {
    console.error("LocalStorage write error:", err);
  }
};

export const db = {
  users: {
    get: async (id: string) => {
      if (isGuestId(id)) {
        return readLocal<any>(GUEST_PROFILE_KEY, null);
      }
      const { data } = await supabase.from("users").select("*").eq("id", id).single();
      return data;
    },
    update: async (id: string, updates: any) => {
      if (isGuestId(id)) {
        const current = readLocal<any>(GUEST_PROFILE_KEY, { id: GUEST_USER_ID });
        const next = { ...current, ...updates, id: GUEST_USER_ID };
        writeLocal(GUEST_PROFILE_KEY, next);
        return next;
      }
      const { data } = await supabase.from("users").update(updates).eq("id", id).select().single();
      return data;
    }
  },
  tutorProfiles: {
    get: async (userId: string) => {
      if (isGuestId(userId)) {
        return readLocal<any>(GUEST_TUTOR_PROFILE_KEY, null);
      }
      const { data } = await supabase.from("tutor_profiles").select("*").eq("user_id", userId).single();
      return data;
    },
    upsert: async (userId: string, profile: any) => {
      if (isGuestId(userId)) {
        const next = { ...profile, id: GUEST_USER_ID, user_id: GUEST_USER_ID };
        writeLocal(GUEST_TUTOR_PROFILE_KEY, next);
        return next;
      }
      const { data } = await supabase.from("tutor_profiles").upsert({ ...profile, id: userId, user_id: userId }).select().single();
      return data;
    }
  },
  aiSessions: {
    getAll: async (userId: string, limit = 50) => {
      if (isGuestId(userId)) {
        const sessions = readLocal<any[]>(GUEST_SESSIONS_KEY, []);
        return sessions.slice(0, limit).map((s) => ({
          ...s,
          updated_at: s.updated_at || s.createdAt || new Date().toISOString(),
          created_at: s.created_at || s.createdAt || new Date().toISOString(),
          mode: s.mode || "text",
        }));
      }
      const { data } = await supabase.from("ai_sessions").select("*").eq("user_id", userId).order("updated_at", { ascending: false }).limit(limit);
      return data || [];
    },
    create: async (userId: string, title = "New Chat", mode = "text") => {
      if (isGuestId(userId)) {
        const now = new Date().toISOString();
        return { id: `session-${Date.now()}`, user_id: GUEST_USER_ID, title, mode, created_at: now, updated_at: now };
      }
      const { data } = await supabase.from("ai_sessions").insert({ user_id: userId, title, mode }).select().single();
      return data;
    },
    update: async (sessionId: string, updates: Record<string, any>) => {
      if (sessionId.startsWith("session-")) {
        return { id: sessionId, ...updates, updated_at: new Date().toISOString() };
      }
      const { data } = await supabase.from("ai_sessions").update({ ...updates, updated_at: new Date().toISOString() }).eq("id", sessionId).select().single();
      return data;
    },
    delete: async (sessionId: string) => {
      if (sessionId.startsWith("session-")) return;
      await supabase.from("ai_sessions").delete().eq("id", sessionId);
    }
  },
  aiMessages: {
    getBySession: async (sessionId: string) => {
      if (sessionId.startsWith("session-")) {
        const sessions = readLocal<any[]>(GUEST_SESSIONS_KEY, []);
        const found = sessions.find((s) => s.id === sessionId);
        return found?.messages || [];
      }
      const { data } = await supabase.from("ai_messages").select("*").eq("session_id", sessionId).order("created_at", { ascending: true });
      return data || [];
    },
    send: async (sessionId: string, role: 'user' | 'assistant' | 'system', content: string, metadata: Record<string, any> = {}) => {
      if (sessionId.startsWith("session-")) {
        return { id: `msg-${Date.now()}`, session_id: sessionId, role, content, metadata };
      }
      const { data } = await supabase.from("ai_messages").insert({ session_id: sessionId, role, content, metadata }).select().single();
      return data;
    },
    deleteBySession: async (sessionId: string) => {
      if (sessionId.startsWith("session-")) return;
      await supabase.from("ai_messages").delete().eq("session_id", sessionId);
    }
  },
  interviews: {
    create: async (userId: string, roleTarget: string, seniority: string) => {
      if (isGuestId(userId)) {
        const list = readLocal<any[]>(GUEST_INTERVIEWS_KEY, []);
        const record = {
          id: `guest-int-${Date.now()}`,
          user_id: GUEST_USER_ID,
          role_target: roleTarget,
          seniority,
          score: null,
          created_at: new Date().toISOString(),
        };
        writeLocal(GUEST_INTERVIEWS_KEY, [record, ...list].slice(0, 20));
        return record;
      }
      const { data } = await supabase.from("interviews").insert({ user_id: userId, role_target: roleTarget, seniority }).select().single();
      return data;
    },
    saveEvaluation: async (interviewId: string, score: number, feedbackJson: any, transcript: any) => {
      if (interviewId.startsWith("guest-int-")) {
        const list = readLocal<any[]>(GUEST_INTERVIEWS_KEY, []);
        const updated = list.map((item) =>
          item.id === interviewId
            ? { ...item, score, feedback_json: feedbackJson, transcript, completed_at: new Date().toISOString() }
            : item
        );
        writeLocal(GUEST_INTERVIEWS_KEY, updated);
        return updated.find((i) => i.id === interviewId) || null;
      }
      const { data } = await supabase.from("interviews").update({ score, feedback_json: feedbackJson, transcript, completed_at: new Date().toISOString() }).eq("id", interviewId).select().single();
      return data;
    },
    getByUser: async (userId: string, limit = 20) => {
      if (isGuestId(userId)) {
        return readLocal<any[]>(GUEST_INTERVIEWS_KEY, []).slice(0, limit);
      }
      const { data } = await supabase.from("interviews").select("*").eq("user_id", userId).order("created_at", { ascending: false }).limit(limit);
      return data || [];
    }
  }
};
