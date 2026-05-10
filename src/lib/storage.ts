import { supabase, isSupabaseConfigured } from "./supabase";
import type { ZoneKey } from "../data/testData";

type PartnerRole = "partner_1" | "partner_2";

export type AppUser = {
  id: string;
  telegram_id: string | null;
  username: string | null;
  name: string;
  marriage_status: string;
  created_at: string;
};

export type Pair = {
  id: string;
  partner_1_user_id: string | null;
  partner_2_user_id: string | null;
  partner_1_name: string;
  partner_2_name: string;
  invite_token: string;
  status: string;
  created_at: string;
  completed_at: string | null;
};

export type AnswerRow = {
  id: string;
  pair_id: string;
  user_id: string;
  partner_role: PartnerRole;
  question_id: number;
  block_id: number;
  value: number;
  created_at: string;
};

export type ResultRow = {
  id: string;
  pair_id: string;
  block_id: number;
  partner_1_avg: number;
  partner_2_avg: number;
  diff: number;
  zone: ZoneKey;
};

export type LeadInput = {
  pair_id: string | null;
  user_id: string | null;
  name: string;
  contact: string;
  interest_type: string;
};

const DB_KEY = "premarital-mini-db-v1";

type LocalDB = {
  users: AppUser[];
  pairs: Pair[];
  answers: AnswerRow[];
  results: ResultRow[];
  leads: (LeadInput & { id: string; status: string; created_at: string })[];
};

const now = () => new Date().toISOString();
const createId = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(16).slice(2)}`;

const createToken = () => Math.random().toString(36).slice(2, 12);

const emptyDb: LocalDB = {
  users: [],
  pairs: [],
  answers: [],
  results: [],
  leads: [],
};

const loadDb = (): LocalDB => {
  const raw = localStorage.getItem(DB_KEY);
  if (!raw) return structuredClone(emptyDb);
  try {
    return JSON.parse(raw) as LocalDB;
  } catch {
    return structuredClone(emptyDb);
  }
};

const saveDb = (db: LocalDB) => {
  localStorage.setItem(DB_KEY, JSON.stringify(db));
};

export const demoMode = !isSupabaseConfigured;

export const createUserAndPair = async (params: {
  name: string;
  partnerName: string;
  marriageStatus: string;
  telegramId?: string;
  username?: string;
}): Promise<{ user: AppUser; pair: Pair }> => {
  const user: AppUser = {
    id: createId(),
    telegram_id: params.telegramId ?? null,
    username: params.username ?? null,
    name: params.name,
    marriage_status: params.marriageStatus,
    created_at: now(),
  };

  const pair: Pair = {
    id: createId(),
    partner_1_user_id: user.id,
    partner_2_user_id: null,
    partner_1_name: params.name,
    partner_2_name: params.partnerName,
    invite_token: createToken(),
    status: "waiting_partner_2",
    created_at: now(),
    completed_at: null,
  };

  if (demoMode) {
    const db = loadDb();
    db.users.push(user);
    db.pairs.push(pair);
    saveDb(db);
    return { user, pair };
  }

  const client = supabase;
  if (!client) throw new Error("Supabase client is unavailable.");

  const { error: userError } = await client.from("users").insert(user);
  if (userError) throw userError;
  const { error: pairError } = await client.from("pairs").insert(pair);
  if (pairError) throw pairError;
  return { user, pair };
};

export const joinPairByInvite = async (params: {
  inviteToken: string;
  name: string;
  marriageStatus: string;
  telegramId?: string;
  username?: string;
}): Promise<{ user: AppUser; pair: Pair }> => {
  const user: AppUser = {
    id: createId(),
    telegram_id: params.telegramId ?? null,
    username: params.username ?? null,
    name: params.name,
    marriage_status: params.marriageStatus,
    created_at: now(),
  };

  if (demoMode) {
    const db = loadDb();
    const pair = db.pairs.find((item) => item.invite_token === params.inviteToken);
    if (!pair) throw new Error("Пара по этой ссылке не найдена.");
    pair.partner_2_user_id = user.id;
    pair.status = "in_progress";
    db.users.push(user);
    saveDb(db);
    return { user, pair };
  }

  const client = supabase;
  if (!client) throw new Error("Supabase client is unavailable.");

  const { data: pairData, error: pairReadError } = await client
    .from("pairs")
    .select("*")
    .eq("invite_token", params.inviteToken)
    .maybeSingle();
  if (pairReadError) throw pairReadError;
  if (!pairData) throw new Error("Пара по этой ссылке не найдена.");

  const pair = pairData as Pair;
  const { error: userError } = await client.from("users").insert(user);
  if (userError) throw userError;
  const { error: pairUpdateError } = await client
    .from("pairs")
    .update({
      partner_2_user_id: user.id,
      status: "in_progress",
    })
    .eq("id", pair.id);
  if (pairUpdateError) throw pairUpdateError;

  return {
    user,
    pair: { ...pair, partner_2_user_id: user.id, status: "in_progress" },
  };
};

export const getPairByInvite = async (inviteToken: string): Promise<Pair | null> => {
  if (demoMode) {
    const db = loadDb();
    return db.pairs.find((item) => item.invite_token === inviteToken) ?? null;
  }

  const client = supabase;
  if (!client) return null;
  const { data } = await client
    .from("pairs")
    .select("*")
    .eq("invite_token", inviteToken)
    .maybeSingle();
  return (data as Pair | null) ?? null;
};

export const saveAnswers = async (
  pairId: string,
  userId: string,
  role: PartnerRole,
  answers: Record<number, number>,
) => {
  const rows: AnswerRow[] = Object.entries(answers).map(([questionId, value]) => ({
    id: createId(),
    pair_id: pairId,
    user_id: userId,
    partner_role: role,
    question_id: Number(questionId),
    block_id: Math.ceil(Number(questionId) / 2),
    value,
    created_at: now(),
  }));

  if (demoMode) {
    const db = loadDb();
    db.answers = db.answers.filter((item) => item.user_id !== userId);
    db.answers.push(...rows);
    saveDb(db);
    return;
  }

  const client = supabase;
  if (!client) return;
  await client.from("answers").delete().eq("user_id", userId);
  const { error } = await client.from("answers").insert(rows);
  if (error) throw error;
};

export const getAnswersByPair = async (
  pairId: string,
): Promise<{ partner1: Record<number, number>; partner2: Record<number, number> }> => {
  const source = demoMode
    ? loadDb().answers.filter((item) => item.pair_id === pairId)
    : (((await supabase?.from("answers").select("*").eq("pair_id", pairId)).data ??
        []) as AnswerRow[]);

  const partner1: Record<number, number> = {};
  const partner2: Record<number, number> = {};

  for (const answer of source) {
    if (answer.partner_role === "partner_1") {
      partner1[answer.question_id] = answer.value;
    } else {
      partner2[answer.question_id] = answer.value;
    }
  }

  return { partner1, partner2 };
};

export const saveResults = async (pairId: string, rows: ResultRow[]) => {
  if (demoMode) {
    const db = loadDb();
    db.results = db.results.filter((item) => item.pair_id !== pairId);
    db.results.push(...rows);
    const pair = db.pairs.find((item) => item.id === pairId);
    if (pair) {
      pair.status = "completed";
      pair.completed_at = now();
    }
    saveDb(db);
    return;
  }

  const client = supabase;
  if (!client) return;
  await client.from("results").delete().eq("pair_id", pairId);
  await client.from("results").insert(rows);
  await client
    .from("pairs")
    .update({ status: "completed", completed_at: now() })
    .eq("id", pairId);
};

export const getResults = async (pairId: string): Promise<ResultRow[]> => {
  if (demoMode) {
    return loadDb().results.filter((item) => item.pair_id === pairId);
  }
  const client = supabase;
  if (!client) return [];
  const { data } = await client.from("results").select("*").eq("pair_id", pairId);
  return (data as ResultRow[]) ?? [];
};

export const isPairCompleted = async (pairId: string): Promise<boolean> => {
  if (demoMode) {
    const pair = loadDb().pairs.find((item) => item.id === pairId);
    return pair?.status === "completed";
  }
  const client = supabase;
  if (!client) return false;
  const { data } = await client
    .from("pairs")
    .select("status")
    .eq("id", pairId)
    .maybeSingle();
  return data?.status === "completed";
};

export const saveLead = async (lead: LeadInput) => {
  const row = {
    id: createId(),
    ...lead,
    status: "new",
    created_at: now(),
  };
  if (demoMode) {
    const db = loadDb();
    db.leads.push(row);
    saveDb(db);
    return;
  }
  const client = supabase;
  if (!client) return;
  const { error } = await client.from("leads").insert(row);
  if (error) throw error;
};
