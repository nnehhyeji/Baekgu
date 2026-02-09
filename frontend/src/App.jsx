import { BrowserRouter, Routes, Route } from 'react-router-dom';
import ProtectedRoute from './components/common/ProtectedRoute';
import Navbar from './components/layout/Navbar';
import Home from './pages/Home';
import Login from './pages/Login';
import Signup from './pages/Signup';
import FindPassword from './pages/FindPassword';
import MyPage from './pages/MyPage';
import EditProfilePage from './pages/EditProfilePage';
import JobPostings from './pages/JobPostings';
import CoverLetterWrite from './pages/CoverLetterWrite';
import CoverLetterList from './pages/CoverLetterList';
import AiAnalysisList from './pages/AiAnalysisList';
import AiAnalysisGuidePage from './pages/AiAnalysisGuidePage';
import AiRepoAnalysisResult from './pages/AiRepoAnalysisResult';
import RepositorySelection from './pages/RepositorySelection';
import AiAnalysisSetting from './pages/AiAnalysisSetting';
import AiAnalysisResult from './pages/AiAnalysisResult';
import GithubCallback from './pages/GithubCallback';

import ChatPage from './pages/ChatPage';
import BookmarkFolderPage from './pages/BookmarkFolderPage';
import PaymentSuccess from './pages/PaymentSuccess';
import PaymentFail from './pages/PaymentFail';
import CreditManagementPage from './pages/CreditManagementPage';

import { ToastContainer, Zoom } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';


import { useEffect } from 'react';
import useAuthStore from './store/useAuthStore';
import { WebSocketProvider } from './context/WebSocketContext';
import ScrollToTop from './components/common/ScrollToTop';

import useActivityRefresh from './hooks/useActivityRefresh';
import GlobalConfirmModal from './components/common/GlobalConfirmModal';

import { Z_INDEX } from './constants/zIndex';

function App() {
  const initializeAuth = useAuthStore(state => state.initialize);
  const checkTokenExpiration = useAuthStore(state => state.checkTokenExpiration);

  // 사용자 활동 기반 10분 단위 세션 연장 (서버 부하 방지)
  useActivityRefresh(10 * 60 * 1000);

  useEffect(() => {
    initializeAuth();
  }, [initializeAuth]);

  return (
    <BrowserRouter>
      <ScrollToTop />
      <WebSocketProvider>
        <ToastContainer
          position="top-center"
          autoClose={700}
          hideProgressBar={true}
          newestOnTop={false}
          closeOnClick
          rtl={false}
          pauseOnFocusLoss={false}
          draggable={false}
          transition={Zoom}
          pauseOnHover={false}
          theme="light"
          limit={1}
          toastClassName="custom-toast"
          style={{ width: "360px", top: "50%", left: "50%", transform: "translate(-50%, -50%)", zIndex: Z_INDEX.TOAST }}
        />
        <GlobalConfirmModal />
        <Navbar />
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Login />} />
          <Route path="/find-password" element={<FindPassword />} />
          <Route path="/signup" element={<Signup />} />
          <Route path="/job-postings" element={<JobPostings />} />
          <Route path="/login/callback" element={<GithubCallback />} />

          {/* Protected Routes */}
          <Route element={<ProtectedRoute />}>
            <Route path="/mypage" element={<MyPage />} />
            <Route path="/mypage/edit" element={<EditProfilePage />} />
            <Route path="/mypage/credit" element={<CreditManagementPage />} />
            <Route path="/bookmarks/:folderId" element={<BookmarkFolderPage />} />

            {/* AI Analysis */}
            <Route path="/ai-reports" element={<AiAnalysisList />} />
            <Route path="/ai-reports/guide" element={<AiAnalysisGuidePage />} />
            <Route path="/ai-reports/select-repo" element={<RepositorySelection />} />
            <Route path="/ai-reports/setting" element={<AiAnalysisSetting />} />
            <Route path="/ai-reports/:id" element={<AiAnalysisResult />} />
            <Route path="/ai-reports/:id/repo/:repoId" element={<AiRepoAnalysisResult />} />

            {/* Cover Letters */}
            <Route path="/cover-letters" element={<CoverLetterList />} />
            <Route path="/cover-letter/write" element={<CoverLetterWrite />} />

            {/* Chat */}
            <Route path="/chat" element={<ChatPage />} />

            {/* Payment */}
            <Route path="/payment/success" element={<PaymentSuccess />} />
            <Route path="/payment/fail" element={<PaymentFail />} />
          </Route>

        </Routes>
      </WebSocketProvider>
    </BrowserRouter>
  );
}

export default App;