import { useEffect } from 'react';
import { useTheme } from '../context/ThemeContext';
import { TERMS, type TermsKind } from '../data/terms';

interface TermsModalProps {
  kind: TermsKind;
  onClose: () => void;
  onAgree: () => void;
}

export default function TermsModal({ kind, onClose, onAgree }: TermsModalProps) {
  const { theme } = useTheme();
  const doc = TERMS[kind];

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const button = (primary: boolean) => ({
    flex: 1, padding: '12px', borderRadius: 10, fontSize: 14, fontWeight: 700,
    fontFamily: 'inherit', cursor: 'pointer',
    border: primary ? 'none' : `1px solid ${theme.border}`,
    background: primary ? theme.ai : theme.panel2,
    color: primary ? '#fff' : theme.text,
  });

  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed', inset: 0, zIndex: 100,
        background: 'rgba(0,0,0,0.5)',
        backdropFilter: 'blur(6px)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={doc.title}
        onClick={e => e.stopPropagation()}
        style={{
          width: '100%', maxWidth: 480, maxHeight: 'calc(100vh - 48px)', margin: '0 16px',
          background: theme.panel, border: `1px solid ${theme.border}`,
          borderRadius: 20, display: 'flex', flexDirection: 'column', overflow: 'hidden',
        }}
      >
        <div style={{
          display: 'flex', alignItems: 'center', gap: 12, padding: '20px 24px',
          borderBottom: `1px solid ${theme.border}`,
        }}>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 17, fontWeight: 800 }}>{doc.title}</div>
            <div style={{ fontSize: 12, color: theme.textMuted, marginTop: 2 }}>시행일 {doc.updatedAt}</div>
          </div>
          <div
            onClick={onClose}
            style={{ flexShrink: 0, cursor: 'pointer', color: theme.textMuted, fontSize: 16 }}
          >
            ✕
          </div>
        </div>

        {/* 본문만 스크롤하고 제목·버튼은 고정한다 */}
        <div style={{
          overflowY: 'auto', padding: '16px 24px',
          display: 'flex', flexDirection: 'column', gap: 16,
        }}>
          {doc.sections.map(section => (
            <div key={section.heading} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <div style={{ fontSize: 14, fontWeight: 700 }}>{section.heading}</div>
              {section.body.map(line => (
                <p key={line} style={{ margin: 0, fontSize: 13, lineHeight: 1.65, color: theme.textMuted }}>{line}</p>
              ))}
            </div>
          ))}
        </div>

        <div style={{ display: 'flex', gap: 10, padding: '16px 24px', borderTop: `1px solid ${theme.border}` }}>
          <button onClick={onClose} style={button(false)}>닫기</button>
          <button onClick={() => { onAgree(); onClose(); }} style={button(true)}>동의하기</button>
        </div>
      </div>
    </div>
  );
}
