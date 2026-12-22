"use client";
import { useEffect, useRef, useState } from "react";
import { signIn, signOut, useSession } from "next-auth/react";
import type { GameState } from "@/types/game";
import Profile from "./Profile";

type Backup = { state: GameState; savedAt: number };
const guestKey = "dien-trang-autosave:guest";
const userKey = (id: string) => "dien-trang-autosave:user:" + id;

function validState(value: unknown): value is GameState {
  if (!value || typeof value !== "object") return false;
  const state = value as GameState;
  return Array.isArray(state.plots) && state.plots.length === 36 &&
    Array.isArray(state.citizens) && Array.isArray(state.buildings);
}
function readBackup(key: string): Backup | null {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    const backup = JSON.parse(raw);
    return validState(backup?.state) && typeof backup.savedAt === "number" ? backup : null;
  } catch { return null; }
}
function writeBackup(key: string, state: GameState) {
  try {
    localStorage.setItem(key, JSON.stringify({ state, savedAt: Date.now() }));
    return true;
  } catch { return false; }
}

export default function GameCloud({ game, refresh }: { game: React.MutableRefObject<GameState>; refresh: () => void }) {
  const { data: session, status } = useSession();
  const [message, setMessage] = useState("Đang kiểm tra dữ liệu...");
  const [ready, setReady] = useState(false);
  const [retry, setRetry] = useState(0);
  const readyRef = useRef(false);
  const inFlight = useRef(false);
  const saveRef = useRef<() => Promise<boolean>>(async () => false);
  const identity = session?.user?.id;

  // Tách bản lưu khách và bản sao của từng tài khoản Google.
  useEffect(() => {
    let active = true;
    readyRef.current = false;
    setReady(false);
    if (status === "loading") return;
    if (!identity) {
      const backup = readBackup(guestKey);
      if (backup) {
        game.current = backup.state;
        game.current.startedAt ??= Date.now();
        refresh();
      }
      readyRef.current = true;
      setReady(true);
      setMessage("Chơi khách · tự lưu trên máy");
      return () => { active = false; readyRef.current = false; };
    }

    setMessage("Đang tải dữ liệu người chơi...");
    fetch("/api/game", { cache: "no-store" }).then(async response => {
      if (!response.ok) throw new Error("load");
      const data = await response.json();
      if (!active) return;
      const backup = readBackup(userKey(identity));
      const remote = data.save?.state;
      const remoteTime = Date.parse(data.save?.updated_at || "") || 0;
      // Bản sao mới hơn có thể chứa các thay đổi chưa gửi được khi mất mạng.
      if (backup && backup.savedAt > remoteTime && (!validState(remote) || (backup.state as GameState & {_resourceGrant?: string})._resourceGrant === (remote as GameState & {_resourceGrant?: string})._resourceGrant)) {
        game.current = backup.state;
        setMessage("Đã khôi phục bản lưu gần nhất trên máy");
      } else if (validState(remote)) {
        game.current = remote;
        setMessage("Đã tải dữ liệu từ PostgreSQL");
      } else {
        const guest = readBackup(guestKey);
        if (guest) {
          game.current = guest.state;
          setMessage("Đã chuyển tiến trình chơi khách vào tài khoản");
        } else {
          setMessage("Sẵn sàng lưu tiến trình vào PostgreSQL");
        }
      }
      game.current.startedAt ??= Date.now();
      refresh();
      readyRef.current = true;
      setReady(true);
    }).catch(() => {
      if (active) setMessage("Không tải được dữ liệu · nhấn thử lại");
    });
    return () => { active = false; readyRef.current = false; };
  }, [identity, status, retry, game]);

  useEffect(() => {
    if (!ready) return;
    const key = identity ? userKey(identity) : guestKey;
    const backup = () => {
      if (readyRef.current && !writeBackup(key, game.current)) {
        setMessage("Không lưu được bản sao trên máy");
      }
    };
    const save = async () => {
      if (!identity || !readyRef.current || inFlight.current) return false;
      inFlight.current = true;
      try {
        const response = await fetch("/api/game", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(game.current),
        });
        if (!response.ok) throw new Error("save");
        setMessage("Đã lưu vào PostgreSQL · " + new Date().toLocaleTimeString("vi-VN"));
        return true;
      } catch {
        setMessage("Chưa lưu được lên máy chủ · sẽ thử lại");
        return false;
      } finally { inFlight.current = false; }
    };
    saveRef.current = save;
    backup();
    if (identity) void save();
    const backupTimer = window.setInterval(backup, 1000);
    const saveTimer = window.setInterval(save, 3000);
    const onHide = () => {
      backup();
      // keepalive chỉ là nỗ lực cuối; bản sao cục bộ dùng để phục hồi nếu kết nối gián đoạn.
      if (identity && !inFlight.current) {
        void fetch("/api/game", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(game.current), keepalive: true }).catch(() => {});
      }
    };
    window.addEventListener("pagehide", onHide);
    return () => {
      backup();
      window.clearInterval(backupTimer);
      window.clearInterval(saveTimer);
      window.removeEventListener("pagehide", onHide);
      saveRef.current = async () => false;
    };
  }, [identity, ready, game]);

  const logout = async () => {
    if (!readyRef.current) return;
    if (inFlight.current) { setMessage("Đang lưu, vui lòng đợi một chút"); return; }
    if (!(await saveRef.current())) return;
    await signOut();
  };

  return <div className="flex flex-wrap items-center gap-2">
    <Profile game={game} refresh={refresh} ready={ready}/>
    <div className="flex flex-col gap-1">
      <span className="text-[10px] text-[#7e9078]" aria-live="polite">{message}</span>
      {identity && <span className="select-all text-[10px] font-semibold text-[#536c4d]">ID game: {identity}</span>}
    </div>
    {identity && !ready && status !== "loading" && <button onClick={() => setRetry(n => n + 1)} className="text-xs underline">Thử lại</button>}
    {status === "loading" ? <span className="text-xs">Đang kiểm tra...</span> : session ?
      <button onClick={logout} className="rounded-xl bg-[#edf3e9] px-3 py-2 text-xs">Đăng xuất · {session.user?.name || "Google"}</button> :
      <button onClick={() => signIn("google")} className="rounded-xl bg-[#718f68] px-3 py-2 text-xs font-semibold text-white">Đăng nhập Google</button>}
  </div>;
}
