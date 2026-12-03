'use client';

// Thanh quản lý mẫu dùng chung cho Thư khen và Nhãn vở: lưu cách trình bày đang dùng thành "Mẫu của tôi",
// cập nhật, đổi tên, xoá mẫu riêng; ẩn mẫu có sẵn không vừa ý và hiện lại khi cần.
import { useState } from 'react';
import { Check, EyeOff, Pencil, Plus, RotateCcw, Save, Trash2, X } from 'lucide-react';
import '@/styles/tm.css';

export default function TemplateManager({ noun, mine, name, hiddenCount, canHide, onSaveNew, onUpdate, onRename, onRemove, onRestore }: {
  /** "mẫu thư" / "mẫu tem" */
  noun: string;
  /** mẫu đang chọn là mẫu riêng của thầy cô */
  mine: boolean;
  /** tên mẫu đang chọn */
  name: string;
  /** số mẫu có sẵn đang ẩn */
  hiddenCount: number;
  /** còn mẫu khác để chọn sau khi ẩn / xoá mẫu này */
  canHide: boolean;
  onSaveNew: (name: string) => void;
  onUpdate: () => void;
  onRename: (name: string) => void;
  onRemove: () => void;
  onRestore: () => void;
}) {
  const [naming, setNaming] = useState<null | 'new' | 'rename'>(null);
  const [text, setText] = useState('');
  const open = (m: 'new' | 'rename') => { setNaming(m); setText(m === 'new' ? `${name} (của tôi)` : name); };
  const done = () => {
    const v = text.trim().slice(0, 60);
    if (!v) return;
    if (naming === 'new') onSaveNew(v); else onRename(v);
    setNaming(null);
  };

  if (naming) {
    return (
      <form className="tm-bar" onSubmit={(e) => { e.preventDefault(); done(); }}>
        <label className="tm-name">
          <span>{naming === 'new' ? `Tên ${noun} mới` : `Đổi tên ${noun}`}</span>
          <input value={text} maxLength={60} autoFocus onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === 'Escape') setNaming(null); }} />
        </label>
        <button type="submit" className="mini-btn tm-ok" disabled={!text.trim()}><Check aria-hidden="true" /> Lưu</button>
        <button type="button" className="mini-btn" onClick={() => setNaming(null)}><X aria-hidden="true" /> Huỷ</button>
      </form>
    );
  }
  return (
    <div className="tm-bar" role="group" aria-label={`Quản lý ${noun}`}>
      <button type="button" className="mini-btn" onClick={() => open('new')} title={`Lưu cách trình bày đang dùng thành ${noun} riêng`}><Plus aria-hidden="true" /> Lưu thành mẫu mới</button>
      {mine && <button type="button" className="mini-btn" onClick={onUpdate} title="Ghi các thay đổi đang dùng vào mẫu này"><Save aria-hidden="true" /> Lưu thay đổi</button>}
      {mine && <button type="button" className="mini-btn" onClick={() => open('rename')}><Pencil aria-hidden="true" /> Đổi tên</button>}
      <button type="button" className="mini-btn tm-del" disabled={!canHide}
        title={canHide ? undefined : 'Cần giữ lại ít nhất một mẫu'}
        onClick={() => { if (window.confirm(mine ? `Xoá “${name}” khỏi Mẫu của tôi? Không khôi phục được.` : `Ẩn mẫu “${name}” khỏi danh sách? (Hiện lại được bất cứ lúc nào.)`)) onRemove(); }}>
        {mine ? <><Trash2 aria-hidden="true" /> Xoá mẫu</> : <><EyeOff aria-hidden="true" /> Ẩn mẫu này</>}
      </button>
      {hiddenCount > 0 && <button type="button" className="mini-btn" onClick={onRestore}><RotateCcw aria-hidden="true" /> Hiện lại {hiddenCount} mẫu đã ẩn</button>}
    </div>
  );
}
