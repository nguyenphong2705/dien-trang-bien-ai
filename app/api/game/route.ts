import { auth } from "@/auth";
import { database } from "@/engine/database";
import { NextResponse } from "next/server";
import {registerPlayer} from "@/engine/admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
async function userId() {
  const session = await auth();
  if (!session?.user?.id) return null;
  const allowed = await registerPlayer(session.user.id, session.user.name ?? "Người chơi", session.user.email ?? null);
  return allowed ? session.user.id : null;
}
async function ensureTable() {
  await database().query(`CREATE TABLE IF NOT EXISTS game_saves (
    user_id TEXT PRIMARY KEY,
    state JSONB NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`);
}
export async function GET() {
  try {
  const id = await userId();
  if (!id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    await ensureTable();
    const result = await database().query("SELECT state, updated_at, updated_at::text AS version FROM game_saves WHERE user_id = $1", [id]);
    return NextResponse.json({ save: result.rows[0] ?? null });
  } catch (error) {
    console.error("Unable to load game", error);
    return NextResponse.json({ error: "Database unavailable" }, { status: 503 });
  }
}
export async function PUT(request: Request) {
  try {
  const id = await userId();
  if (!id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (Number(request.headers.get("content-length") || 0) > 200_000) return NextResponse.json({ error: "Save too large" }, { status: 413 });
    const text = await request.text();
    if (text.length > 200_000) return NextResponse.json({ error: "Save too large" }, { status: 413 });
    const state = JSON.parse(text);
    const sim = state?.schemaVersion === 4 && Array.isArray(state.fields) && state.fields.length <= 100 && Array.isArray(state.vehicles) && state.vehicles.length > 0 && state.vehicles.length <= 100 && Array.isArray(state.buildings) && state.buildings.length <= 500 && Array.isArray(state.implements) && state.implements.length <= 200 && typeof state.money === 'number' && Number.isFinite(state.money);
    if (!sim && (!state || !Array.isArray(state.plots) || state.plots.length !== 36 || !Array.isArray(state.citizens) || !Array.isArray(state.buildings) || state.citizens.length > 500 || state.buildings.length > 500 || typeof state.startedAt !== "number")) {
      return NextResponse.json({ error: "Invalid save" }, { status: 400 });
    }
    await ensureTable();
    const expected = request.headers.get("X-Save-Version");
    // Version checks are atomic, including when two clients create a save at once.
    if (expected !== null) {
      const result = expected === "new"
        ? await database().query(`INSERT INTO game_saves(user_id,state,updated_at) VALUES ($1,$2::jsonb,NOW()) ON CONFLICT (user_id) DO NOTHING RETURNING updated_at::text AS version`, [id, JSON.stringify(state)])
        : await database().query(`UPDATE game_saves SET state = CASE
            WHEN $2::jsonb->>'schemaVersion' IS DISTINCT FROM '4' AND state ? '_resourceGrant' AND state->>'_resourceGrant' IS DISTINCT FROM $2::jsonb->>'_resourceGrant'
            THEN $2::jsonb || jsonb_build_object('_resourceGrant', state->'_resourceGrant', 'wood', state->'wood', 'stone', state->'stone', 'coins', state->'coins', 'food', state->'food')
            ELSE $2::jsonb END, updated_at=NOW() WHERE user_id=$1 AND updated_at=$3::timestamptz RETURNING updated_at::text AS version`, [id, JSON.stringify(state), expected]);
      if (!result.rowCount) return NextResponse.json({error:"Save conflict"}, {status:409});
      return NextResponse.json({ok:true,version:result.rows[0].version});
    }
    // Older clients retain their existing save protocol.
    const result = await database().query(`INSERT INTO game_saves(user_id, state, updated_at) VALUES ($1, $2::jsonb, NOW()) ON CONFLICT (user_id) DO UPDATE SET state = CASE
      WHEN EXCLUDED.state->>'schemaVersion' IS DISTINCT FROM '4' AND game_saves.state ? '_resourceGrant' AND game_saves.state->>'_resourceGrant' IS DISTINCT FROM EXCLUDED.state->>'_resourceGrant'
      THEN EXCLUDED.state || jsonb_build_object('_resourceGrant', game_saves.state->'_resourceGrant', 'wood', game_saves.state->'wood', 'stone', game_saves.state->'stone', 'coins', game_saves.state->'coins', 'food', game_saves.state->'food')
      ELSE EXCLUDED.state END, updated_at = NOW() RETURNING updated_at::text AS version`, [id, JSON.stringify(state)]);
    return NextResponse.json({ok:true,version:result.rows[0].version});
  } catch (error) {
    console.error("Unable to save game", error);
    return NextResponse.json({ error: "Could not save" }, { status: 503 });
  }
}

// POST is the current client protocol; PUT remains available for older versions.
export async function POST(request: Request) { return PUT(request); }
