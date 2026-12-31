import type { RoomPicture as Name } from '@/data/roomIdeas'

const box = { fill: 'var(--card)', stroke: 'var(--ink-2)', strokeWidth: 2 }
const soft = { fill: 'var(--fill-2)' }, on = { fill: 'var(--brand)' }
const line = { stroke: 'var(--ink-2)', strokeWidth: 2, fill: 'none', strokeLinecap: 'round' as const }

const ART: Record<Name, React.ReactNode> = {
  closet: <><rect x="60" y="14" width="200" height="112" rx="4" {...box} /><path d="M160 14v112M60 34h200M160 92h100" {...line} />
    {[72, 86, 100].map(x => <rect key={x} x={x} y="38" width="10" height="66" rx="2" {...on} />)}{[118, 132, 145].map(x => <rect key={x} x={x} y="38" width="10" height="44" rx="2" {...soft} />)}
    <rect x="112" y="100" width="42" height="22" rx="2" {...on} opacity=".55" />{[170, 184, 198, 212, 226, 240].map(x => <rect key={x} x={x} y="38" width="10" height="38" rx="2" {...soft} />)}
    <rect x="168" y="98" width="38" height="24" rx="2" {...on} opacity=".55" /><rect x="212" y="98" width="38" height="24" rx="2" {...soft} /></>,
  shoes: <><path d="M80 50h160M80 88h160M80 124h160M80 30v94M240 30v94" {...line} />{[44, 82, 118].map((y, r) => [94, 146, 198].map((x, c) => <path key={`${y}${x}`} d={`M${x} ${y}v-14h10l6 7 16 3v4z`} {...(r === 0 || c === 1 ? on : { fill: 'var(--muted)' })} />))}</>,
  desk: <><path d="M60 92h200M76 92v36M244 92v36" {...line} /><rect x="126" y="40" width="68" height="42" rx="4" {...box} /><rect x="132" y="46" width="56" height="30" {...on} opacity=".3" /><rect x="142" y="82" width="36" height="9" {...soft} /><path d="M92 90V58l18-14" {...line} /><path d="M104 38l16 8-8 10z" {...on} /><rect x="214" y="72" width="14" height="19" rx="2" {...on} /></>,
  layout: <><rect x="70" y="12" width="180" height="116" rx="2" {...box} /><rect x="82" y="24" width="52" height="74" rx="4" {...soft} /><rect x="88" y="28" width="40" height="16" rx="3" {...box} /><rect x="194" y="24" width="44" height="26" rx="2" {...on} /><circle cx="216" cy="62" r="8" {...soft} /><path d="M186 12h58" stroke="var(--info)" strokeWidth="5" /><path d="M208 128a34 34 0 0 1 34-34v34" {...line} /><path d="M200 110H150V90" stroke="var(--brand)" strokeWidth="2" strokeDasharray="5 5" fill="none" /></>,
  sort: <>{[['Usar', 62, on], ['Donar', 134, soft], ['Botar', 206, soft]].map(([t, x, s]) => <g key={t as string}><path d={`M${x} 52h52l-5 56h-42z`} {...(s as object)} /><path d={`M${x} 52h52`} {...line} /><text x={(x as number) + 26} y="128" textAnchor="middle" fontSize="14" fill="var(--ink-2)">{t as string}</text></g>)}<path d="M76 46V24h22v22M150 46l6-20 14 18" {...line} /></>,
  drawer: <><rect x="66" y="34" width="188" height="84" rx="4" {...box} /><path d="M160 34v84" {...line} />{[76, 90, 104, 118, 132, 146].map((x, i) => <rect key={x} x={x - 2} y="44" width="10" height="64" rx="3" {...(i % 2 ? soft : on)} />)}{[52, 80].map(y => [172, 198, 224].map((x, i) => <rect key={`${x}${y}`} x={x} y={y} width="20" height="20" rx="8" {...(i === 1 ? on : soft)} />))}</>,
  cables: <><path d="M50 40h220M70 40v88M250 40v88" {...line} /><rect x="112" y="52" width="96" height="18" rx="4" {...box} />{[126, 146, 166, 186].map(x => <circle key={x} cx={x} cy="61" r="4" {...soft} />)}<path d="M126 70c0 26 34 18 34 58M146 70c0 22 14 22 14 58M186 70c0 28-26 20-26 58" stroke="var(--muted)" strokeWidth="3" fill="none" /><rect x="152" y="98" width="17" height="9" rx="2" {...on} /></>,
  reset: <><path d="M60 118h200M72 118V62M248 118V86" {...line} /><rect x="72" y="86" width="176" height="24" rx="6" {...on} opacity=".5" /><rect x="80" y="70" width="44" height="18" rx="7" {...box} /></>,
  light: <><path d="M50 126h220" {...line} /><rect x="64" y="22" width="60" height="70" {...box} /><path d="M94 22v70M64 57h60" {...line} />{[142, 172, 202].map(x => <rect key={x} x={x} y="34" width="22" height="30" {...box} />)}<path d="M246 126V76" {...line} /><path d="M232 76l8-24h12l8 24z" fill="var(--warn)" /><path d="M172 126v-14h22v14zM183 112c-14-6-12-20-12-20s14 2 12 20c-2-18 12-22 12-22s4 16-12 22" {...on} /></>,
}

export function RoomPicture({ name }: { name: Name }) {
  return <svg viewBox="0 0 320 140" aria-hidden className="w-full max-h-44 rounded-xl bg-fill">{ART[name]}</svg>
}
