import { useRef } from "react";

/**
 * Stable React keys for an editable list stored without ids, so enter/exit
 * animations follow the right row. Call `remove(i)` / `insert(i)` just before
 * the matching state change; other length changes (reset, month switch) are
 * reconciled by appending or trimming keys.
 */
export function useListKeys(length: number) {
  const keys = useRef<string[]>([]);
  const n = useRef(0);
  const make = () => `k${n.current++}`;
  while (keys.current.length < length) keys.current.push(make());
  if (keys.current.length > length) keys.current = keys.current.slice(0, length);
  return {
    keys: keys.current,
    remove: (i: number) => { keys.current.splice(i, 1); },
    insert: (i: number) => { keys.current.splice(i, 0, make()); },
  };
}
