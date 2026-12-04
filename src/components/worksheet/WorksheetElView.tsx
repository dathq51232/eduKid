'use client';

import EmojiText from '@/components/EmojiText';
import { MASCOT_EMOJI, type WsEl } from '@/lib/worksheet/types';

/** Hình nhỏ: đường dẫn ảnh (/emoji/…) hoặc emoji (hiện bằng hình 3D nếu có) */
function Pic({ v }: { v?: string }) {
  if (!v) return <span>🖼️</span>;
  // eslint-disable-next-line @next/next/no-img-element -- hình có sẵn trong dự án
  if (v.startsWith('/')) return <img src={v} alt="" className="pse-pic" draggable={false} />;
  return <EmojiText text={v} className="pse-emo" />;
}

/** Dòng kẻ cho học sinh viết: ô li (4 dòng mảnh + 1 dòng đậm), kẻ ngang, chấm */
function Lines({ style, rows, color }: { style: 'oli' | 'ke' | 'cham'; rows: number; color: string }) {
  const n = Math.max(1, Math.min(30, rows));
  if (style === 'oli') {
    return (
      <div className="pse-oli" style={{ ['--c' as string]: color, gridTemplateRows: `repeat(${n}, 1fr)` }}>
        {Array.from({ length: n }, (_, i) => <div key={i} className="pse-oli-row" />)}
      </div>
    );
  }
  return (
    <div className="pse-lines" style={{ gridTemplateRows: `repeat(${n}, 1fr)` }}>
      {Array.from({ length: n }, (_, i) => <div key={i} style={{ borderBottom: `1.6px ${style === 'cham' ? 'dotted' : 'solid'} ${color}` }} />)}
    </div>
  );
}

const PASTEL_PILLS = ['#d1fae5', '#fce7f3', '#dbeafe', '#fef3c7', '#ede9fe', '#ffedd5'];
const TRAIN_COLORS = ['#f9a8d4', '#93c5fd', '#fde047', '#86efac', '#c4b5fd', '#fdba74'];
const ANIMAL_MAP = { bear: '🐻', monkey: '🐒', rabbit: '🐰', owl: '🦉' };

function MathSvg({ kind }: { kind: 'cubes' | 'triangle' | 'desk' | 'house' }) {
  if (kind === 'triangle') {
    return (
      <svg viewBox="0 0 120 96" style={{ width: '100%', height: '100%' }}>
        <polygon points="60,8 10,88 110,88" fill="#fff" stroke="#334155" strokeWidth="2.2" />
        <line x1="60" y1="8" x2="45" y2="88" stroke="#334155" strokeWidth="1.8" />
        <line x1="60" y1="8" x2="78" y2="88" stroke="#334155" strokeWidth="1.8" />
      </svg>
    );
  }
  if (kind === 'cubes') {
    return (
      <svg viewBox="0 0 130 110" style={{ width: '100%', height: '100%' }}>
        {[
          { x: 20, y: 68, c: '#3b82f6' }, { x: 48, y: 68, c: '#ef4444' }, { x: 76, y: 68, c: '#22c55e' },
          { x: 34, y: 40, c: '#f59e0b' }, { x: 62, y: 40, c: '#8b5cf6' },
          { x: 48, y: 12, c: '#ec4899' },
        ].map((b, i) => (
          <g key={i} transform={`translate(${b.x}, ${b.y})`}>
            <rect width="26" height="26" rx="3" fill={b.c} stroke="#1e293b" strokeWidth="1.5" />
            <polygon points="0,0 8,-6 34,-6 26,0" fill={b.c} opacity="0.8" stroke="#1e293b" strokeWidth="1.2" />
          </g>
        ))}
      </svg>
    );
  }
  if (kind === 'desk') {
    return (
      <svg viewBox="0 0 220 150" style={{ width: '100%', height: '100%' }}>
        <rect x="20" y="90" width="180" height="12" rx="4" fill="#d97706" stroke="#78350f" strokeWidth="2" />
        <rect x="30" y="102" width="12" height="40" fill="#b45309" />
        <rect x="145" y="102" width="45" height="40" rx="3" fill="#f59e0b" stroke="#78350f" strokeWidth="1.8" />
        <rect x="75" y="38" width="70" height="46" rx="5" fill="#0ea5e9" stroke="#1e293b" strokeWidth="2.5" />
        <rect x="104" y="84" width="12" height="6" fill="#334155" />
        <rect x="42" y="64" width="22" height="26" rx="4" fill="#22c55e" />
        <circle cx="53" cy="56" r="10" fill="#4ade80" />
        <rect x="155" y="54" width="34" height="36" rx="3" fill="#ef4444" />
        <rect x="160" y="60" width="24" height="6" fill="#fef08a" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 180 120" style={{ width: '100%', height: '100%' }}>
      <polygon points="90,14 24,60 156,60" fill="#ef4444" stroke="#7f1d1d" strokeWidth="2" />
      <rect x="36" y="60" width="108" height="52" fill="#fef3c7" stroke="#92400e" strokeWidth="2" />
      <rect x="76" y="76" width="28" height="36" fill="#d97706" />
      <text x="12" y="104" fontSize="22">🧒</text>
      <text x="142" y="104" fontSize="22">👧</text>
      <text x="80" y="28" fontSize="18">🧗</text>
    </svg>
  );
}

export default function WorksheetElView({ el }: { el: WsEl }) {
  switch (el.kind) {
    case 'header':
      return (
        <div className="pse-head">
          <div className="pse-header">{el.title}</div>
          {el.sub && <div className="pse-head-sub">{el.sub}</div>}
          {el.showStudentInfo && (
            <div className="pse-head-info">
              <span className="is-name">{el.nameLabel} <i /></span>
              <span className="is-class">{el.classLabel} <i /></span>
            </div>
          )}
        </div>
      );

    case 'ribbon':
      return (
        <div className="pse-ribbon" style={{ background: el.bg, color: el.textColor }}>
          <span className="pse-tape is-tl" style={{ background: el.tapeColor }} />
          <span>{el.text}</span>
          <span className="pse-tape is-br" style={{ background: el.tapeColor }} />
        </div>
      );

    case 'prompt': {
      const textParts = el.highlight && el.text.includes(el.highlight)
        ? el.text.split(el.highlight)
        : null;
      return (
        <div className="pse-prompt">
          <span className="pse-prompt-badge">
            <span className="pse-prompt-mascot">{MASCOT_EMOJI[el.mascot]}</span>
            {el.num}
          </span>
          <span>
            {textParts ? (
              <>
                <EmojiText text={textParts[0]} />
                <span style={{ color: '#dc2626' }}>{el.highlight}</span>
                <EmojiText text={textParts.slice(1).join(el.highlight)} />
              </>
            ) : <EmojiText text={el.text} />}
          </span>
        </div>
      );
    }

    case 'mcq':
      return (
        <div className="pse-mcq" style={{ position: 'relative' }}>
          {el.items.map((it, idx) => (
            <div key={idx} className="pse-mcq-item" style={{ paddingRight: el.sideImg && el.sideImg !== 'none' && idx >= el.items.length - 2 ? 120 : 0 }}>
              {it.q && (
                <div className="pse-mcq-q">
                  <span>{el.bullet === 'dot' ? '●' : MASCOT_EMOJI[el.bullet]}</span>
                  <span><EmojiText text={it.q} /></span>
                </div>
              )}
              <div className={`pse-mcq-opts cols-${el.cols}`}>
                {it.opts.map((o, oi) => <span key={oi}><EmojiText text={o} /></span>)}
              </div>
            </div>
          ))}
          {el.sideImg && el.sideImg !== 'none' && (
            <div style={{ position: 'absolute', right: 6, bottom: 4, width: 108, height: 86 }}>
              <MathSvg kind={el.sideImg === 'triangle' ? 'triangle' : 'cubes'} />
            </div>
          )}
        </div>
      );

    case 'match':
      if (el.layout === 'rows') {
        return (
          <div className="pse-match-rows">
            <div className="pse-match-pic-row">
              {el.leftItems.map((it, i) => (
                <div key={i} className="pse-match-pic">
                  <Pic v={it.icon} />
                </div>
              ))}
            </div>
            <div className="pse-match-cloud-row">
              {el.rightItems.map((it, i) => (
                <div key={i} className="pse-cloud-pill">{it.label}</div>
              ))}
            </div>
          </div>
        );
      }
      return (
        <div className="pse-match-cols">
          {el.leftItems.length === 1 && el.rightItems.length > 1 ? (
            <div style={{ display: 'grid', gridTemplateColumns: '0.95fr 1.2fr', gap: 12, alignItems: 'center' }}>
              <div style={{ border: '1.5px solid #94a3b8', borderRadius: 12, padding: '14px 8px', textAlign: 'center', fontSize: 28, background: '#fff' }}>
                <div><Pic v={el.leftItems[0].icon} /></div>
                <div style={{ fontSize: 12, fontWeight: 700, marginTop: 4 }}>{el.leftItems[0].label}</div>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: 12.5, fontWeight: 600 }}>
                {el.rightItems.map((r, i) => <div key={i}>• {r.label}</div>)}
              </div>
            </div>
          ) : (
            el.leftItems.map((l, i) => (
              <div key={i} className="pse-match-col-pair">
                <div className="pse-match-box"><EmojiText text={l.label} /></div>
                <span style={{ textAlign: 'center', fontWeight: 900 }}>• •</span>
                <div className="pse-match-box"><EmojiText text={el.rightItems[i]?.label ?? ''} /></div>
              </div>
            ))
          )}
        </div>
      );

    case 'fill_cards':
      return (
        <div className="pse-fill-grid" style={{ gridTemplateColumns: `repeat(${Math.min(5, Math.max(2, el.items.length))}, 1fr)` }}>
          {el.items.map((it, i) => (
            <div key={i} className="pse-fill-card">
              <div className={`pse-fill-pic${el.shape === 'octagon' ? ' is-oct' : ''}`}>
                <Pic v={it.icon} />
              </div>
              <span className="pse-fill-cap">{it.caption}</span>
            </div>
          ))}
        </div>
      );

    case 'tf_table':
      return (
        <div className="pse-tf">
          {el.scene !== 'none' && (
            <div style={{ height: 84, alignSelf: 'center', width: 150 }}>
              <MathSvg kind={el.scene === 'desk' ? 'desk' : 'house'} />
            </div>
          )}
          {el.rows.map((r, i) => (
            <div key={i} className="pse-tf-row">
              <span>• <EmojiText text={r} /></span>
              <span className="pse-tf-box" />
            </div>
          ))}
        </div>
      );

    case 'train':
      return (
        <div className="pse-train">
          {el.bubbleText && <div className="pse-train-bubble">{el.bubbleText}</div>}
          <div className="pse-train-cars">
            <span className="pse-train-loco">🚂</span>
            {el.cars.map((c, i) => (
              <div
                key={i}
                className={`pse-train-car is-${el.carShape}`}
                style={{ background: el.colorTheme === 'bright' ? TRAIN_COLORS[i % TRAIN_COLORS.length] : PASTEL_PILLS[i % PASTEL_PILLS.length] }}
              >
                {c}
              </div>
            ))}
          </div>
        </div>
      );

    case 'calc_card':
      return (
        <div className="pse-calc">
          <div className="pse-calc-animal">{ANIMAL_MAP[el.animal]}</div>
          <div className="pse-calc-box" style={{ borderColor: el.borderColor }}>
            {el.lines.map((l, i) => <div key={i}>{l}</div>)}
          </div>
        </div>
      );

    case 'pills':
      return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div className="pse-pills" style={{ gridTemplateColumns: `repeat(${el.cols}, 1fr)` }}>
            {el.items.map((it, i) => (
              <div key={i} className="pse-pill-item" style={{ background: PASTEL_PILLS[i % PASTEL_PILLS.length] }}>
                <EmojiText text={it} />
              </div>
            ))}
          </div>
          {el.showWriteLine && (
            <div style={{ borderBottom: '1.5px dotted #64748b', height: 22 }} />
          )}
        </div>
      );

    case 'write_circles':
      return (
        <div className="pse-circles-wrap">
          {el.groups.map((g, gi) => (
            <div key={gi} className="pse-circle-grp">
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, background: '#fef3c7', border: '1.5px solid #f59e0b', borderRadius: 99, padding: '4px 10px', fontWeight: 800, fontSize: 13 }}>
                <span>{g.badgeIcon}</span>
                <span>{g.badgeText}</span>
              </span>
              {Array.from({ length: g.circles }).map((_, ci) => (
                <div key={ci} className="pse-write-circle" />
              ))}
            </div>
          ))}
        </div>
      );

    case 'odd_one':
      return (
        <div className="pse-odd-one">
          <span style={{ background: '#fee2e2', border: '1.5px solid #ef4444', borderRadius: 99, padding: '5px 10px', fontWeight: 900, fontSize: 13 }}>
            🦞 {el.badgeText}
          </span>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {el.words.map((w, i) => <span key={i} className="pse-odd-word">{w}</span>)}
          </div>
        </div>
      );

    case 'img':
      if (!el.src && el.svgKind) return <MathSvg kind={el.svgKind} />;
      // eslint-disable-next-line @next/next/no-img-element -- hình 3D có sẵn trong dự án
      return <img src={el.src} alt="" draggable={false} style={{ width: '100%', height: '100%', objectFit: 'contain' }} />;

    case 'lines':
      return <Lines style={el.style} rows={el.rows} color={el.color} />;

    case 'table':
      return (
        <table className="pse-table">
          <tbody>
            {el.cells.map((row, ri) => (
              <tr key={ri} style={ri === 0 && el.header ? { background: el.color, fontWeight: 800 } : undefined}>
                {row.map((c, ci) => <td key={ci}><EmojiText text={c} /></td>)}
              </tr>
            ))}
          </tbody>
        </table>
      );

    case 'text':
    default:
      return (
        <div
          style={{
            width: '100%',
            height: '100%',
            fontSize: el.size,
            color: el.color,
            fontWeight: el.bold ? 800 : 500,
            fontStyle: el.italic ? 'italic' : 'normal',
            textAlign: el.align,
            background: el.bg || 'transparent',
            border: el.border ? `1.6px solid ${el.border}` : undefined,
            borderRadius: el.border ? 12 : undefined,
            padding: el.border ? '6px 10px' : 4,
            lineHeight: 1.4,
            whiteSpace: 'pre-wrap',
          }}
        >
          <EmojiText text={el.text} />
        </div>
      );
  }
}
