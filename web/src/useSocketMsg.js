import { useEffect, useState } from 'react';
import { subscribe } from './socket.js';

export function useSocketMsg(filter) {
  const [msg, setMsg] = useState(null);
  useEffect(() => {
    return subscribe((m) => {
      if (!filter || filter(m)) setMsg(m);
    });
  }, [filter]);
  return msg;
}