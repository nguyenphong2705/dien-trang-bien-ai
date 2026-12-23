'use client';
import dynamic from 'next/dynamic';
import {useSession} from 'next-auth/react';

const GameCanvas3D = dynamic(() => import('./GameCanvas3D'), { ssr: false });

export default function Game() {
  const {data:session,status}=useSession();const identity=session?.user?.id??'guest';
  return <div className="fixed inset-0 w-screen h-screen overflow-hidden select-none">{status==='loading'?<div className="grid h-full place-items-center bg-slate-900 text-white">Đang tải tài khoản…</div>:<GameCanvas3D key={identity} identity={identity} />}</div>;
}
