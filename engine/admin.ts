import {auth} from '@/auth';
import {database} from '@/engine/database';

export async function adminId(){const session=await auth();const id=session?.user?.id;const allowed=(process.env.ADMIN_GAME_IDS??'').split(',').map(v=>v.trim()).filter(Boolean);return id&&allowed.includes(id)?id:null}
export function sameOrigin(request:Request){const origin=request.headers.get('origin');return !!origin&&origin===new URL(request.url).origin}
export async function ensureAdminTables(){await database().query(`
 CREATE TABLE IF NOT EXISTS game_saves (user_id TEXT PRIMARY KEY, state JSONB NOT NULL, updated_at TIMESTAMPTZ NOT NULL DEFAULT now());
 CREATE TABLE IF NOT EXISTS player_profiles (user_id TEXT PRIMARY KEY, display_name TEXT NOT NULL DEFAULT '', email TEXT, blocked BOOLEAN NOT NULL DEFAULT FALSE, last_seen TIMESTAMPTZ NOT NULL DEFAULT now());
 CREATE TABLE IF NOT EXISTS gift_codes (code TEXT PRIMARY KEY, reward_coins INTEGER NOT NULL DEFAULT 0, reward_food INTEGER NOT NULL DEFAULT 0, reward_wood INTEGER NOT NULL DEFAULT 0, reward_stone INTEGER NOT NULL DEFAULT 0, max_uses INTEGER NOT NULL, uses INTEGER NOT NULL DEFAULT 0, expires_at TIMESTAMPTZ, active BOOLEAN NOT NULL DEFAULT TRUE, created_at TIMESTAMPTZ NOT NULL DEFAULT now());
 CREATE TABLE IF NOT EXISTS gift_redemptions (code TEXT NOT NULL REFERENCES gift_codes(code), user_id TEXT NOT NULL, redeemed_at TIMESTAMPTZ NOT NULL DEFAULT now(), PRIMARY KEY(code,user_id));
`)}
export async function registerPlayer(id:string,name:string,email:string|null){await ensureAdminTables();const result=await database().query(`INSERT INTO player_profiles(user_id,display_name,email) VALUES($1,$2,$3) ON CONFLICT(user_id) DO UPDATE SET display_name=EXCLUDED.display_name,email=EXCLUDED.email,last_seen=now() RETURNING blocked`,[id,name.slice(0,120),email]);return !result.rows[0].blocked}
