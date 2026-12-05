import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useTheme } from '../context/ThemeContext';
import MoigoLogo from '../components/MoigoLogo';
import { useAuth } from '../context/AuthContext';

export default function LoginPage() {
  const { theme, mode, toggle } = useTheme();
  const { loginWithEmail, loginWithGoogle } = useAuth();
  const navigate = useNavigate();
  // 회원가입 화면에서 넘어왔으면 가입한 이메일이 들어 있다
  const signedUpEmail = (useLocation().state as { signedUpEmail?: string } | null)?.signedUpEmail;
  const [email, setEmail] = useState(signedUpEmail ?? '');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleEmailLogin = async () => {
    setError('');
    setSubmitting(true);
    try {
      await loginWithEmail(email, password);
      navigate('/');
    } catch (err) {
      setError(err instanceof Error ? err.message : '로그인에 실패했습니다');
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleLogin = async () => {
    setError('');
    try {
      await loginWithGoogle();
      navigate('/');
    } catch (err) {
      setError(err instanceof Error ? err.message : '로그인에 실패했습니다');
    }
  };

  return (
    <div style={{
      minHeight: '100vh', background: theme.bg, color: theme.text,
      display: 'flex', alignItems: 'center', justifyContent: 'center',
    }}>
      <div style={{ position: 'absolute', top: 20, left: 24 }}>
        <div
          role="link"
          onClick={() => navigate('/')}
          style={{
            // 오른쪽 테마 버튼(이모지 때문에 더 높음)과 높이를 맞춘다
            display: 'flex', alignItems: 'center', gap: 6, height: 35, boxSizing: 'border-box',
            padding: '0 12px', borderRadius: 20, border: `1px solid ${theme.border}`,
            cursor: 'pointer', fontSize: 13, fontWeight: 600, color: theme.textMuted,
          }}
        >
          <span>←</span>
          <span>메인</span>
        </div>
      </div>
      <div style={{ position: 'absolute', top: 20, right: 24 }}>
        <div
          onClick={toggle}
          style={{
            display: 'flex', alignItems: 'center', gap: 8,
            padding: '6px 12px', borderRadius: 20, border: `1px solid ${theme.border}`,
            cursor: 'pointer', fontSize: 13, fontWeight: 600, color: theme.textMuted,
          }}
        >
          <span>{mode === 'dark' ? '🌙' : '☀️'}</span>
          <span>{mode === 'dark' ? '다크' : '라이트'}</span>
        </div>
      </div>

      <div style={{ width: '100%', maxWidth: 400, padding: '0 24px' }}>
        <div style={{ textAlign: 'center', marginBottom: 40 }}>
          <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 16 }}>
            <MoigoLogo size={52} />
          </div>
          <div style={{ fontSize: 26, fontWeight: 800, letterSpacing: '-0.02em' }}>모이고</div>
          <div style={{ fontSize: 14, color: theme.textMuted, marginTop: 6 }}>
            AI가 함께하는 스마트 모의매매
          </div>
        </div>

        <div style={{
          background: theme.panel, border: `1px solid ${theme.border}`,
          borderRadius: 16, padding: 28,
          display: 'flex', flexDirection: 'column', gap: 16,
        }}>
          {signedUpEmail && (
            <div role="status" style={{
              background: theme.aiSoft, border: `1px solid ${theme.ai}`, borderRadius: 10,
              padding: '12px 14px', textAlign: 'center', lineHeight: 1.5,
            }}>
              <div style={{ fontSize: 14, fontWeight: 800 }}>🎉 회원가입이 완료되었습니다!</div>
              <div style={{ fontSize: 13, color: theme.textMuted }}>모이고와 함께하게 되어 기뻐요. 로그인해 주세요.</div>
            </div>
          )}

          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <label style={{ fontSize: 13, fontWeight: 600, color: theme.textMuted }}>이메일</label>
            <input
              type="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              placeholder="이메일을 입력하세요"
              style={{
                padding: '11px 14px', borderRadius: 9,
                border: `1px solid ${theme.border}`,
                background: theme.panel2, color: theme.text,
                fontSize: 14, fontFamily: 'inherit', outline: 'none',
              }}
            />
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <label style={{ fontSize: 13, fontWeight: 600, color: theme.textMuted }}>비밀번호</label>
            <input
              type="password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              placeholder="비밀번호를 입력하세요"
              style={{
                padding: '11px 14px', borderRadius: 9,
                border: `1px solid ${theme.border}`,
                background: theme.panel2, color: theme.text,
                fontSize: 14, fontFamily: 'inherit', outline: 'none',
              }}
            />
            <div style={{ textAlign: 'right', fontSize: 12, color: theme.ai, cursor: 'pointer' }}>
              비밀번호 찾기
            </div>
          </div>

          {error && (
            <div style={{ fontSize: 12, color: theme.down, textAlign: 'center' }}>{error}</div>
          )}

          <button
            onClick={handleEmailLogin}
            disabled={submitting}
            style={{
              padding: '12px 0', borderRadius: 10,
              background: theme.ai, color: theme.aiText,
              fontSize: 15, fontWeight: 700, border: 'none',
              cursor: submitting ? 'default' : 'pointer', fontFamily: 'inherit', marginTop: 4,
              opacity: submitting ? 0.7 : 1,
            }}
          >
            {submitting ? '로그인 중...' : '로그인'}
          </button>

          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{ flex: 1, height: 1, background: theme.border }} />
            <span style={{ fontSize: 12, color: theme.textMuted }}>또는</span>
            <div style={{ flex: 1, height: 1, background: theme.border }} />
          </div>

          <button
            onClick={handleGoogleLogin}
            style={{
              padding: '11px 0', borderRadius: 10,
              background: theme.panel2, color: theme.text,
              fontSize: 14, fontWeight: 600, border: `1px solid ${theme.border}`,
              cursor: 'pointer', fontFamily: 'inherit',
            }}
          >
            Google로 로그인
          </button>
        </div>

        <div style={{ textAlign: 'center', marginTop: 20, fontSize: 13, color: theme.textMuted }}>
          계정이 없으신가요?{' '}
          <span
            onClick={() => navigate('/signup')}
            style={{ color: theme.ai, fontWeight: 600, cursor: 'pointer' }}
          >회원가입</span>
        </div>
      </div>
    </div>
  );
}
