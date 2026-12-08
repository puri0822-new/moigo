import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTheme } from '../context/ThemeContext';
import MoigoLogo from '../components/MoigoLogo';
import { API_BASE_URL } from '../lib/api';
import TermsModal from '../components/TermsModal';
import type { TermsKind } from '../data/terms';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// 길이와 문자 종류(소문자·대문자·숫자·특수문자)로 0~4점을 매긴다
function passwordScore(pw: string): number {
  if (pw.length < 8) return pw ? 1 : 0;
  const kinds = [/[a-z]/, /[A-Z]/, /[0-9]/, /[^A-Za-z0-9]/].filter(re => re.test(pw)).length;
  let score = kinds >= 3 ? 3 : 2;
  if (kinds >= 3 && pw.length >= 12) score = 4;
  return score;
}

const STRENGTH_LEVELS = [
  { label: '', color: '' },
  { label: '약함', color: '#ef4444' },
  { label: '보통', color: '#f59e0b' },
  { label: '강함', color: '#22c55e' },
  { label: '매우 강함', color: '#16a34a' },
];

export default function SignupPage() {
  const { theme, mode, toggle } = useTheme();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [passwordConfirm, setPasswordConfirm] = useState('');
  const [nickname, setNickname] = useState('');
  const [allAgreed, setAllAgreed] = useState(false);
  const [termsAgreed, setTermsAgreed] = useState(false);
  const [privacyAgreed, setPrivacyAgreed] = useState(false);
  const [marketingAgreed, setMarketingAgreed] = useState(false);
  const [error, setError] = useState('');
  const [openTerms, setOpenTerms] = useState<TermsKind | null>(null);
  // 입력 도중에는 경고를 띄우지 않고, 칸을 벗어난 뒤부터 보여 준다
  const [emailTouched, setEmailTouched] = useState(false);

  // 중복확인을 마친 닉네임과 결과. 닉네임을 고치면 다시 확인해야 한다
  const [nicknameCheck, setNicknameCheck] = useState<{ nickname: string; available: boolean; message: string } | null>(null);
  const [nicknameChecking, setNicknameChecking] = useState(false);
  const nicknameStatus = nicknameCheck && nicknameCheck.nickname === nickname.trim() ? nicknameCheck : null;

  const emailInvalid = emailTouched && email !== '' && !EMAIL_PATTERN.test(email);
  const strengthScore = passwordScore(password);
  const strength = STRENGTH_LEVELS[strengthScore];

  const handleAllAgree = (checked: boolean) => {
    setAllAgreed(checked);
    setTermsAgreed(checked);
    setPrivacyAgreed(checked);
    setMarketingAgreed(checked);
  };

  const handleIndividualAgree = (setter: (v: boolean) => void, value: boolean) => {
    setter(value);
    if (!value) setAllAgreed(false);
    else {
      const next = { terms: termsAgreed, privacy: privacyAgreed, marketing: marketingAgreed };
      if (setter === setTermsAgreed) next.terms = true;
      if (setter === setPrivacyAgreed) next.privacy = true;
      if (setter === setMarketingAgreed) next.marketing = true;
      if (next.terms && next.privacy && next.marketing) setAllAgreed(true);
    }
  };

  const handleNicknameCheck = async () => {
    const target = nickname.trim();
    if (!target || nicknameChecking) return;
    setNicknameChecking(true);
    try {
      const res = await fetch(`${API_BASE_URL}/auth/nickname-check?nickname=${encodeURIComponent(target)}`);
      const data = await res.json();
      if (!res.ok) {
        setNicknameCheck({ nickname: target, available: false, message: data.message || data.detail || '닉네임을 확인하지 못했습니다' });
        return;
      }
      setNicknameCheck({ nickname: target, available: data.data.available, message: data.message });
    } catch {
      setNicknameCheck({ nickname: target, available: false, message: '서버 연결에 실패했습니다' });
    } finally {
      setNicknameChecking(false);
    }
  };

  const handleSubmit = async () => {
    setError('');
    if (!email || !password || !passwordConfirm || !nickname) {
      setError('모든 필드를 입력해주세요'); return;
    }
    if (!EMAIL_PATTERN.test(email)) {
      setEmailTouched(true);
      setError('올바른 이메일 형식이 아닙니다'); return;
    }
    if (password !== passwordConfirm) {
      setError('비밀번호가 일치하지 않습니다'); return;
    }
    if (password.length < 8) {
      setError('비밀번호는 8자 이상이어야 합니다'); return;
    }
    if (!nicknameStatus) {
      setError('닉네임 중복확인을 해주세요'); return;
    }
    if (!nicknameStatus.available) {
      setError('다른 닉네임을 입력해주세요'); return;
    }
    if (!termsAgreed || !privacyAgreed) {
      setError('필수 약관에 동의해주세요'); return;
    }

    try {
      const res = await fetch(`${API_BASE_URL}/auth/signup`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, nickname, marketing_agreed: marketingAgreed }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.message || data.detail || '회원가입에 실패했습니다'); return;
      }
      // 로그인 화면에서 가입 완료 안내를 띄우고 이메일을 미리 채운다
      navigate('/login', { state: { signedUpEmail: email } });
    } catch {
      setError('서버 연결에 실패했습니다');
    }
  };

  // 줄을 누르면 체크가 바뀌므로, 보기는 클릭이 줄까지 올라가지 않게 막는다
  const viewButton = (kind: TermsKind) => (
    <span
      role="button"
      onClick={e => { e.stopPropagation(); setOpenTerms(kind); }}
      style={{ fontSize: 12, color: theme.textMuted, textDecoration: 'underline', cursor: 'pointer', padding: '4px 0 4px 8px' }}
    >
      보기
    </span>
  );

  const agreeTo: Record<TermsKind, () => void> = {
    service: () => handleIndividualAgree(setTermsAgreed, true),
    privacy: () => handleIndividualAgree(setPrivacyAgreed, true),
    marketing: () => handleIndividualAgree(setMarketingAgreed, true),
  };

  const inputStyle = {
    padding: '11px 14px', borderRadius: 9,
    border: `1px solid ${theme.border}`,
    background: theme.panel2, color: theme.text,
    fontSize: 14, fontFamily: 'inherit', outline: 'none', width: '100%',
    boxSizing: 'border-box' as const,
  };

  const checkRowStyle = {
    display: 'flex', alignItems: 'center', gap: 10,
    padding: '10px 0', cursor: 'pointer', fontSize: 13,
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

      <div style={{ width: '100%', maxWidth: 400, padding: '40px 24px' }}>
        <div style={{ textAlign: 'center', marginBottom: 32 }}>
          <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 16 }}>
            <MoigoLogo size={52} />
          </div>
          <div style={{ fontSize: 24, fontWeight: 800, letterSpacing: '-0.02em' }}>회원가입</div>
          <div style={{ fontSize: 14, color: theme.textMuted, marginTop: 6 }}>
            모이고와 함께 스마트한 모의투자를 시작하세요
          </div>
        </div>

        <div style={{
          background: theme.panel, border: `1px solid ${theme.border}`,
          borderRadius: 16, padding: 28,
          display: 'flex', flexDirection: 'column', gap: 14,
        }}>
          {/* 이메일 */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <label style={{ fontSize: 13, fontWeight: 600, color: theme.textMuted }}>이메일</label>
            <input
              type="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              onBlur={() => setEmailTouched(true)}
              placeholder="이메일을 입력하세요"
              style={{ ...inputStyle, borderColor: emailInvalid ? '#ef4444' : theme.border }}
            />
            {emailInvalid && (
              <span style={{ fontSize: 12, color: '#ef4444' }}>올바른 이메일 형식이 아닙니다 (예: name@example.com)</span>
            )}
          </div>

          {/* 비밀번호 */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <label style={{ fontSize: 13, fontWeight: 600, color: theme.textMuted }}>비밀번호</label>
            <input
              type="password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              placeholder="8자 이상 입력하세요"
              style={inputStyle}
            />
            {password && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div style={{ flex: 1, display: 'flex', gap: 4 }}>
                  {[1, 2, 3, 4].map(i => (
                    <div
                      key={i}
                      style={{
                        flex: 1, height: 4, borderRadius: 2,
                        background: i <= strengthScore ? strength.color : theme.border,
                        transition: 'background 0.2s',
                      }}
                    />
                  ))}
                </div>
                <span style={{ fontSize: 12, fontWeight: 600, color: strength.color, minWidth: 52, textAlign: 'right' }}>
                  {strength.label}
                </span>
              </div>
            )}
            {password && password.length < 8 && (
              <span style={{ fontSize: 12, color: theme.textMuted }}>8자 이상 입력해주세요</span>
            )}
          </div>

          {/* 비밀번호 확인 */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <label style={{ fontSize: 13, fontWeight: 600, color: theme.textMuted }}>비밀번호 확인</label>
            <input
              type="password"
              value={passwordConfirm}
              onChange={e => setPasswordConfirm(e.target.value)}
              placeholder="비밀번호를 다시 입력하세요"
              style={{
                ...inputStyle,
                borderColor: passwordConfirm && password !== passwordConfirm ? '#ef4444' : theme.border,
              }}
            />
            {passwordConfirm && password !== passwordConfirm && (
              <span style={{ fontSize: 12, color: '#ef4444' }}>비밀번호가 일치하지 않습니다</span>
            )}
          </div>

          {/* 닉네임 */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <label style={{ fontSize: 13, fontWeight: 600, color: theme.textMuted }}>닉네임</label>
            <div style={{ display: 'flex', gap: 8 }}>
              <input
                type="text"
                value={nickname}
                onChange={e => setNickname(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter') handleNicknameCheck(); }}
                placeholder="닉네임을 입력하세요"
                style={{
                  ...inputStyle, flex: 1, minWidth: 0,
                  borderColor: nicknameStatus ? (nicknameStatus.available ? '#22c55e' : '#ef4444') : theme.border,
                }}
              />
              <button
                type="button"
                onClick={handleNicknameCheck}
                disabled={!nickname.trim() || nicknameChecking}
                style={{
                  padding: '0 14px', borderRadius: 9, flexShrink: 0,
                  border: `1px solid ${theme.ai}`, background: 'transparent', color: theme.ai,
                  fontSize: 13, fontWeight: 700, fontFamily: 'inherit',
                  cursor: !nickname.trim() || nicknameChecking ? 'default' : 'pointer',
                  opacity: !nickname.trim() || nicknameChecking ? 0.5 : 1,
                }}
              >
                {nicknameChecking ? '확인 중…' : '중복확인'}
              </button>
            </div>
            {nicknameStatus && (
              <span style={{ fontSize: 12, color: nicknameStatus.available ? '#22c55e' : '#ef4444' }}>
                {nicknameStatus.message}
              </span>
            )}
          </div>

          {/* 약관 동의 */}
          <div style={{
            border: `1px solid ${theme.border}`, borderRadius: 10,
            padding: '4px 14px', marginTop: 4,
          }}>
            {/* 전체 동의 */}
            <div
              onClick={() => handleAllAgree(!allAgreed)}
              style={{ ...checkRowStyle, fontWeight: 700, borderBottom: `1px solid ${theme.border}` }}
            >
              <div style={{
                width: 18, height: 18, borderRadius: 4,
                border: `2px solid ${allAgreed ? theme.ai : theme.border}`,
                background: allAgreed ? theme.ai : 'transparent',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                flexShrink: 0,
              }}>
                {allAgreed && <span style={{ color: theme.bg, fontSize: 11, fontWeight: 800 }}>✓</span>}
              </div>
              전체 동의
            </div>

            {/* 서비스 이용약관 */}
            <div
              onClick={() => handleIndividualAgree(setTermsAgreed, !termsAgreed)}
              style={checkRowStyle}
            >
              <div style={{
                width: 18, height: 18, borderRadius: 4,
                border: `2px solid ${termsAgreed ? theme.ai : theme.border}`,
                background: termsAgreed ? theme.ai : 'transparent',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                flexShrink: 0,
              }}>
                {termsAgreed && <span style={{ color: theme.bg, fontSize: 11, fontWeight: 800 }}>✓</span>}
              </div>
              <span style={{ flex: 1 }}>서비스 이용약관 동의 <span style={{ color: '#ef4444' }}>(필수)</span></span>
              {viewButton('service')}
            </div>

            {/* 개인정보 수집 */}
            <div
              onClick={() => handleIndividualAgree(setPrivacyAgreed, !privacyAgreed)}
              style={checkRowStyle}
            >
              <div style={{
                width: 18, height: 18, borderRadius: 4,
                border: `2px solid ${privacyAgreed ? theme.ai : theme.border}`,
                background: privacyAgreed ? theme.ai : 'transparent',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                flexShrink: 0,
              }}>
                {privacyAgreed && <span style={{ color: theme.bg, fontSize: 11, fontWeight: 800 }}>✓</span>}
              </div>
              <span style={{ flex: 1 }}>개인정보 수집 및 이용 동의 <span style={{ color: '#ef4444' }}>(필수)</span></span>
              {viewButton('privacy')}
            </div>

            {/* 마케팅 수신 */}
            <div
              onClick={() => handleIndividualAgree(setMarketingAgreed, !marketingAgreed)}
              style={checkRowStyle}
            >
              <div style={{
                width: 18, height: 18, borderRadius: 4,
                border: `2px solid ${marketingAgreed ? theme.ai : theme.border}`,
                background: marketingAgreed ? theme.ai : 'transparent',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                flexShrink: 0,
              }}>
                {marketingAgreed && <span style={{ color: theme.bg, fontSize: 11, fontWeight: 800 }}>✓</span>}
              </div>
              <span style={{ flex: 1 }}>마케팅 수신 동의 <span style={{ color: theme.textMuted }}>(선택)</span></span>
              {viewButton('marketing')}
            </div>
          </div>

          {/* 에러 메시지 */}
          {error && (
            <div style={{ fontSize: 13, color: '#ef4444', textAlign: 'center' }}>{error}</div>
          )}

          {/* 회원가입 버튼 */}
          <button
            onClick={handleSubmit}
            style={{
              padding: '12px 0', borderRadius: 10,
              background: theme.ai, color: theme.bg,
              fontSize: 15, fontWeight: 700, border: 'none',
              cursor: 'pointer', fontFamily: 'inherit', marginTop: 4,
            }}
          >
            회원가입
          </button>
        </div>

        <div style={{ textAlign: 'center', marginTop: 20, fontSize: 13, color: theme.textMuted }}>
          이미 계정이 있으신가요?{' '}
          <span
            onClick={() => navigate('/login')}
            style={{ color: theme.ai, fontWeight: 600, cursor: 'pointer' }}
          >
            로그인
          </span>
        </div>
      </div>

      {openTerms && (
        <TermsModal kind={openTerms} onClose={() => setOpenTerms(null)} onAgree={agreeTo[openTerms]} />
      )}
    </div>
  );
}
