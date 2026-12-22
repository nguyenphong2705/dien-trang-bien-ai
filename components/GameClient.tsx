'use client';

import {useEffect, useState} from 'react';
import Game from '@/components/Game';

// Game state depends on the browser clock, local storage and random orders.
// Render the same placeholder on the server and the first client render.
export default function GameClient() {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  if (!mounted) {
    return <main className="min-h-screen bg-[#171b16] p-6 text-[#f2e8d5]" aria-busy="true">Đang tải điền trang…</main>;
  }
  return <Game/>;
}
