import { useNavigate } from 'react-router-dom';
import { useTheme } from '../context/ThemeContext';

// 받침이 있으면 '은', 없으면 '는'
function topicParticle(word: string) {
  const code = word.charCodeAt(word.length - 1) - 0xac00;
  return code >= 0 && code <= 11171 && code % 28 !== 0 ? '은' : '는';
}

/** 둘러보기 중 내 계좌·회원 설정처럼 로그인해야 쓸 수 있는 화면 대신 보여 준다 */
export default function LoginRequired({ title }: { title: string }) {
  const { theme } = useTheme();
  const navigate = useNavigate();

  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '80px 24px' }}>
      <div style={{
        maxWidth: 380, width: '100%', textAlign: 'center',
        background: theme.panel, border: `1px solid ${theme.border}`, borderRadius: 16, padding: '36px 28px',
        display: 'flex', flexDirection: 'column', gap: 10,
      }}>
        <div style={{ fontSize: 32 }}>🔒</div>
        <div style={{ fontSize: 18, fontWeight: 800 }}>{title}{topicParticle(title)} 로그인 후 이용할 수 있어요</div>
        <div style={{ fontSize: 13, color: theme.textMuted, lineHeight: 1.6 }}>
          가입하면 가상 자금으로 바로 모의매매를 시작할 수 있어요.
        </div>
        <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
          <button
            onClick={() => navigate('/login')}
            style={{
              flex: 1, padding: '11px 0', borderRadius: 10, border: `1px solid ${theme.border}`,
              background: 'transparent', color: theme.text, fontSize: 14, fontWeight: 700,
              fontFamily: 'inherit', cursor: 'pointer',
            }}
          >
            로그인
          </button>
          <button
            onClick={() => navigate('/signup')}
            style={{
              flex: 1, padding: '11px 0', borderRadius: 10, border: 'none',
              background: theme.ai, color: theme.aiText, fontSize: 14, fontWeight: 700,
              fontFamily: 'inherit', cursor: 'pointer',
            }}
          >
            회원가입
          </button>
        </div>
      </div>
    </div>
  );
}
