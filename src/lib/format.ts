/** Dauer seit `fromIso` als m:ss bzw. h:mm:ss. */
export function elapsed(fromIso: string, now: number, toIso?: string) {
  const end = toIso ? +new Date(toIso) : now;
  const sec = Math.max(0, Math.floor((end - +new Date(fromIso)) / 1000));
  return clock(sec);
}

export function clock(sec: number) {
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const ss = sec % 60;
  return h ? `${h}:${String(m).padStart(2, '0')}:${String(ss).padStart(2, '0')}` : `${m}:${String(ss).padStart(2, '0')}`;
}

export function kg(v: number) {
  return v >= 10000 ? `${(v / 1000).toFixed(1).replace('.', ',')} t` : `${Math.round(v).toLocaleString('de-DE')} kg`;
}
