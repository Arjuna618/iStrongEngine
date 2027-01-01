import React, { useEffect, useRef, useState } from 'react';
import { Box } from './ui/icons';
import { Modal } from './kit/Modal';
import { useOpenWindowCount } from './kit/windowStack';
import { canView3D, getView3D, setView3DTold, view3DTold } from '../utils/view3d';

const TURN_MS = 450;

export const View3DNotice: React.FC<{ ready: boolean }> = ({ ready }) => {
  const [open, setOpen] = useState(false);
  const free = useOpenWindowCount() === 0;
  const after = useRef(false); if (!free) after.current = true;
  useEffect(() => {
    if (view3DTold() || open || !ready || !free) return;
    const t = setTimeout(() => { if (canView3D() && getView3D()) setOpen(true); }, after.current ? TURN_MS : 0);
    return () => clearTimeout(t);
  }, [ready, free, open]);
  if (!open) return null;
  return (
    <Modal title="3D Mode Is Now On" icon={<Box size={18} />} size="sm" onClose={() => { setView3DTold(); setOpen(false); }}
      footer={close => <button type="button" className="k-btn k-btn-primary k-btn-md flex-1" onClick={() => { setView3DTold(); close(); }}>Got It</button>}>
      <p className="k-modal-text">With the latest update, every match is shown in 3D by default. If you like the flat look more, you can turn off 3D View in App Settings at any time.</p>
    </Modal>
  );
};
