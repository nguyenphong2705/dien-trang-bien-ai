"use client";
import { useEffect, useRef, useState } from "react";
import { signIn, signOut, useSession } from "next-auth/react";
import type { GameState } from "@/types/game";
import Profile from "./Profile";
import { catchUpOffline } from "@/engine/gameLoop";
import { SAVE_VERSION, ensureWorld } from "@/engine/world";

type Backup = { state: GameState; savedAt: number; cloudVersion?: string | null; schemaVersion?:number };
const guestKey = "dien-trang-autosave:guest";
const userKey = (id: string) => "dien-trang-autosave:user:" + id;
function validState(value: unknown): value is GameState {
  if (!value || typeof value !== "object") return false;
  const state = value as GameState;
  return Array.isArray(state.plots) && state.plots.length === 36 && Array.isArray(state.citizens) && Array.isArray(state.buildings);
}
function readBackup(key: string): Backup | null {
  try { const value = JSON.parse(localStorage.getItem(key) || "null"); if (!validState(value?.state) || typeof value.savedAt !== "number") return null; if ((value.schemaVersion ?? 0) < SAVE_VERSION) { ensureWorld(value.state); value.schemaVersion=SAVE_VERSION; try { localStorage.setItem(key,JSON.stringify(value)); } catch {} } return value; } catch { return null; }
}
function writeBackup(key: string, state: GameState, cloudVersion?: string | null): boolean {
  try { localStorage.setItem(key, JSON.stringify({ state, savedAt: Date.now(), cloudVersion, schemaVersion:SAVE_VERSION })); return true; } catch { return false; }
}
export default function GameCloud({ game, refresh }: { game: React.MutableRefObject<GameState>; refresh: () => void }) {
  const { data: session, status } = useSession();
  const identity = session?.user?.id;
  const [message, setMessage] = useState("Đang kiểm tra dữ liệu...");
  const [ready, setReady] = useState(false);
  const [cloudReady, setCloudReady] = useState(false);
  const [retry, setRetry] = useState(0);
  const [conflict, setConflict] = useState<{local:GameState;remote:GameState;version:string}>();
  const lastCloud = useRef("");
  const lastLocal = useRef("");
  const cloudVersion = useRef<string | null | undefined>(undefined);
  const initialState = useRef<GameState>(JSON.parse(JSON.stringify(game.current)));
  const inFlight = useRef(false);
  const saveRef = useRef<() => Promise<boolean>>(async () => false);

  useEffect(() => {
    let active = true;
    setReady(false); setCloudReady(false); setConflict(undefined); lastCloud.current = ""; lastLocal.current = ""; cloudVersion.current = undefined;
    if (status === "loading") return;
    const apply = (state: GameState) => { game.current = state; game.current.startedAt ??= Date.now(); ensureWorld(game.current); catchUpOffline(game.current); refresh(); };
    if (!identity) {
      const backup = readBackup(guestKey); apply(backup?.state ?? JSON.parse(JSON.stringify(initialState.current)));
      setMessage("Chơi khách · tự lưu trên máy"); setReady(true);
      return () => { active = false; };
    }
    setMessage("Đang tải dữ liệu người chơi...");
    fetch("/api/game", { cache: "no-store" }).then(async response => {
      if (!response.ok) throw new Error("load");
      const data = await response.json(); if (!active) return;
      const backup = readBackup(userKey(identity));
      const remote = data.save?.state;
      const remoteTime = Date.parse(data.save?.updated_at || "") || 0;
      const version = typeof data.save?.version === "string" ? data.save.version : null;
      cloudVersion.current = version;
      if (validState(remote)) lastCloud.current = JSON.stringify(remote);
      if (backup && validState(remote) && (backup.cloudVersion !== version || (backup.state as GameState & {_resourceGrant?:string})._resourceGrant !== (remote as GameState & {_resourceGrant?:string})._resourceGrant)) {
        apply(backup.state); cloudVersion.current = backup.cloudVersion;
        setConflict({local:backup.state,remote,version:version!});
        setMessage("Bản lưu trên máy và cloud khác nhau · chọn bản muốn tiếp tục"); setReady(true); return;
      }
      if (backup && (!validState(remote) || (backup.cloudVersion === version && (backup.state as GameState & {_resourceGrant?: string})._resourceGrant === (remote as GameState & {_resourceGrant?: string})._resourceGrant))) {
        apply(backup.state); setMessage("Đã khôi phục bản lưu trên máy");
      } else if (validState(remote)) { apply(remote); setMessage("Đã tải bản lưu cloud"); }
      else { const guest = readBackup(guestKey); apply(guest?.state ?? JSON.parse(JSON.stringify(initialState.current))); setMessage("Sẵn sàng lưu cloud"); }
      setCloudReady(true); setReady(true);
    }).catch(() => {
      if (!active) return;
      const backup = readBackup(userKey(identity)); apply(backup?.state ?? JSON.parse(JSON.stringify(initialState.current))); cloudVersion.current = backup?.cloudVersion;
      setMessage("Cloud chưa khả dụng · lưu trên máy, nhấn thử lại để đồng bộ"); setReady(true);
    });
    return () => { active = false; };
  }, [identity, status, retry, game]);

  useEffect(() => {
    if (!ready) return;
    let active = true;
    const key = identity ? userKey(identity) : guestKey;
    const backup = () => {
      const serialized = JSON.stringify(game.current);
      if (serialized !== lastLocal.current) {
        if (writeBackup(key, game.current, cloudVersion.current)) lastLocal.current = serialized;
        else if (active) setMessage("Không lưu được bản sao trên máy");
      }
      return serialized;
    };
    const save = async () => {
      const serialized = backup();
      if (!identity || !cloudReady || inFlight.current) return false;
      if (serialized === lastCloud.current) return true;
      inFlight.current = true;
      try {
        const response = await fetch("/api/game", {method:"POST", headers:{"Content-Type":"application/json", "X-Save-Version": cloudVersion.current ?? "new"}, body:serialized});
        if (response.status === 409) { if (active) { setCloudReady(false); setMessage("Cloud đã thay đổi · bản trên máy được giữ lại, tạm dừng đồng bộ"); } return false; }
        if (!response.ok) throw new Error("save");
        const result = await response.json(); cloudVersion.current = result.version;
        writeBackup(key, game.current, cloudVersion.current);
        lastCloud.current = serialized;
        if (active) setMessage("Đã lưu cloud · " + new Date().toLocaleTimeString("vi-VN"));
        return true;
      } catch { if (active) setMessage("Chưa lưu được cloud · sẽ thử lại"); return false; }
      finally { inFlight.current = false; }
    };
    saveRef.current = save;
    backup();
    const localTimer = window.setInterval(backup, 1000);
    const cloudTimer = window.setInterval(() => { void save(); }, 90000);
    const onHide = () => { backup(); };
    const onChange = () => { backup(); };
    const onRedeem = (event: Event) => {
      const detail = (event as CustomEvent<{previousVersion:string; version:string}>).detail;
      if (detail?.previousVersion === cloudVersion.current) cloudVersion.current = detail.version;
      backup();
    };
    window.addEventListener("game:changed", onChange);
    window.addEventListener("pagehide", onHide);
    window.addEventListener("game:redeemed", onRedeem);
    return () => { backup(); active = false; clearInterval(localTimer); clearInterval(cloudTimer); window.removeEventListener("game:changed", onChange); window.removeEventListener("pagehide", onHide); window.removeEventListener("game:redeemed", onRedeem); saveRef.current = async () => false; };
  }, [identity, ready, cloudReady, game]);

  const resolveConflict = (choice: "local" | "remote") => {
    if (!conflict || !identity) return;
    try {
      // Keep the discarded copy available for manual recovery.
      localStorage.setItem(userKey(identity) + ":conflict-backup", JSON.stringify({state: choice === "local" ? conflict.remote : game.current, savedAt: Date.now()}));
    } catch { setMessage("Không thể tạo bản dự phòng; hãy giải phóng bộ nhớ trình duyệt"); return; }
    cloudVersion.current = conflict.version;
    lastCloud.current = JSON.stringify(conflict.remote);
    if (choice === "remote") { game.current = conflict.remote; ensureWorld(game.current); catchUpOffline(game.current); refresh(); }
    lastLocal.current = "";
    writeBackup(userKey(identity), game.current, cloudVersion.current);
    setConflict(undefined); setCloudReady(true);
    setMessage(choice === "local" ? "Đã chọn bản trên máy · sẽ đồng bộ cloud" : "Đã chọn bản cloud · bản trên máy được sao lưu");
  };
  const logout = async () => {
    if (identity && !writeBackup(userKey(identity),game.current,cloudVersion.current)) { setMessage("Không lưu được bản sao trên máy"); return; }
    await signOut();
  };
  return <div className="flex flex-wrap items-center gap-2">
    <Profile game={game} refresh={refresh} ready={ready} beforeRedeem={async () => !!identity && cloudReady && !inFlight.current && typeof cloudVersion.current==="string"}/>
    <div className="flex flex-col gap-1"><span className="text-[10px] text-[#7e9078]" aria-live="polite">{message}</span>{identity && <span className="select-all text-[10px] font-semibold text-[#536c4d]">ID game: {identity}</span>}</div>
    {conflict && <span className="flex gap-2"><button onClick={() => resolveConflict("local")} className="rounded bg-amber-200 px-2 py-1 text-xs text-black">Dùng bản trên máy</button><button onClick={() => resolveConflict("remote")} className="rounded bg-amber-200 px-2 py-1 text-xs text-black">Dùng bản cloud</button></span>}
    {identity && ready && cloudReady && <button onClick={() => void saveRef.current()} className="text-xs underline">Lưu cloud</button>}
    {identity && !cloudReady && status !== "loading" && <button onClick={() => setRetry(n => n + 1)} className="text-xs underline">Thử lại cloud</button>}
    {status === "loading" ? <span className="text-xs">Đang kiểm tra...</span> : session ? <button onClick={logout} className="rounded-xl bg-[#edf3e9] px-3 py-2 text-xs">Đăng xuất · {session.user?.name || "Google"}</button> : <button onClick={() => signIn("google")} className="rounded-xl bg-[#718f68] px-3 py-2 text-xs font-semibold text-white">Đăng nhập Google</button>}
  </div>;
}
