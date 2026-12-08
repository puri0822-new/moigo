import type { ReactNode } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useTheme } from './context/ThemeContext';
import { useAuth } from './context/AuthContext';
import LandingPage from './pages/LandingPage';
import LoginPage from './pages/LoginPage';
import SignupPage from './pages/SignupPage';
import DashboardPage from './pages/DashboardPage';
import StockDetailPage from './pages/StockDetailPage';
import PortfolioPage from './pages/PortfolioPage';
import RankingPage from './pages/RankingPage';
import FeedPage from './pages/FeedPage';
import AiAnalysisPage from './pages/AiAnalysisPage';
import SettingsPage from './pages/SettingsPage';
import AppLayout from './components/layout/AppLayout';
import LoginRequired from './components/LoginRequired';

// 로그인했거나 둘러보기 중이면 들어올 수 있다
function PrivateRoute({ children }: { children: ReactNode }) {
  const { isAuthenticated, isGuest } = useAuth();
  return isAuthenticated || isGuest ? <>{children}</> : <Navigate to="/" replace />;
}

// 둘러보기로는 볼 수 없는 내 정보 화면
function MemberOnly({ title, children }: { title: string; children: ReactNode }) {
  const { isAuthenticated } = useAuth();
  return isAuthenticated ? <>{children}</> : <LoginRequired title={title} />;
}

export default function App() {
  const { theme } = useTheme();
  return (
    <div style={{ background: theme.bg, color: theme.text, minHeight: '100vh' }}>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/signup" element={<SignupPage />} />
        <Route element={<PrivateRoute><AppLayout /></PrivateRoute>}>
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/ai-analysis" element={<AiAnalysisPage />} />
          <Route path="/stock/:code" element={<StockDetailPage />} />
          <Route path="/portfolio" element={<MemberOnly title="내 계좌"><PortfolioPage /></MemberOnly>} />
          <Route path="/ranking" element={<RankingPage />} />
          <Route path="/feed" element={<FeedPage />} />
          <Route path="/settings" element={<MemberOnly title="회원 설정"><SettingsPage /></MemberOnly>} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </div>
  );
}
