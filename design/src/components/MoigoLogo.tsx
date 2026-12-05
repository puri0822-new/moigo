// 모이고 로고 (헤더·파비콘과 같은 그라데이션 + 상승 차트)
export default function MoigoLogo({ size = 52 }: { size?: number }) {
  return (
    <div style={{
      width: size, height: size, borderRadius: size * 0.27,
      background: 'linear-gradient(135deg, #4F6EF7, #7B5EA7)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
    }}>
      <svg width={size * 0.6} height={size * 0.6} viewBox="0 0 64 64" fill="none" aria-label="모이고">
        <polyline points="8,48 22,36 32,41 44,22" stroke="white" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round"/>
        <circle cx="44" cy="22" r="6" fill="white" opacity="0.3"/>
        <circle cx="44" cy="22" r="4" fill="white"/>
        <line x1="44" y1="12" x2="44" y2="16" stroke="white" strokeWidth="3" strokeLinecap="round" opacity="0.8"/>
        <line x1="54" y1="22" x2="50" y2="22" stroke="white" strokeWidth="3" strokeLinecap="round" opacity="0.8"/>
        <line x1="51" y1="15" x2="48" y2="18" stroke="white" strokeWidth="3" strokeLinecap="round" opacity="0.8"/>
      </svg>
    </div>
  );
}
