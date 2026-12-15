import { useCallback, useEffect, useRef, useState } from 'react';
import { BookOpen, History, ScanLine, User as UserIcon } from 'lucide-react';
import InspectView from './components/InspectView';
import HistoryView from './components/HistoryView';
import GuideSettingsView from './components/GuideSettingsView';
import AuthView from './components/AuthView';
import AccountView from './components/AccountView';
import {
  checkHealth,
  fetchHistory,
  getInitialApiUrl,
  predictMango,
} from './services/api';
import {
  clearSession,
  fetchBackendProfile,
  getStoredSession,
  saveSession,
} from './services/auth';
import { buildDemoPrediction } from './utils/mangoDomain';

export default function App() {
  const [activeTab, setActiveTab] = useState('inspect');

  // Auth & account session state: app requires Login/Register before entering
  const [session, setSession] = useState(() => getStoredSession());

  // Backend base URL (configured via .env.local VITE_API_URL)
  const [apiUrl] = useState(() => getInitialApiUrl());
  const [apiStatus, setApiStatus] = useState('checking'); // 'checking' | 'online' | 'offline'

  // Inspection workflow state
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [inspectError, setInspectError] = useState('');
  const [inspectResult, setInspectResult] = useState(null);

  // History state
  const [serverHistory, setServerHistory] = useState([]);
  const [demoHistory, setDemoHistory] = useState([]);
  const [isHistoryLoading, setIsHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState('');

  const previewUrlRef = useRef(null);
  const authToken = session?.mode === 'colab' ? session?.accessToken : null;

  const revokePreview = useCallback(() => {
    if (previewUrlRef.current && previewUrlRef.current.startsWith('blob:')) {
      URL.revokeObjectURL(previewUrlRef.current);
    }
    previewUrlRef.current = null;
  }, []);

  useEffect(() => {
    return () => revokePreview();
  }, [revokePreview]);

  const loadHistory = useCallback(
    async (targetUrl, token = authToken) => {
      setIsHistoryLoading(true);
      setHistoryError('');
      try {
        const rows = await fetchHistory(targetUrl, 30, token);
        setServerHistory(rows);
      } catch (err) {
        setHistoryError(err?.message || 'Gagal mengambil riwayat.');
      } finally {
        setIsHistoryLoading(false);
      }
    },
    [authToken]
  );

  // Initial health check + silent session sync on mount
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        await checkHealth(apiUrl);
        if (!active) return;
        setApiStatus('online');

        if (authToken) {
          try {
            const freshUser = await fetchBackendProfile(apiUrl, authToken);
            if (active && freshUser) {
              const current = getStoredSession();
              if (current) {
                setSession(saveSession({ ...current, user: freshUser }));
              }
            }
          } catch (authErr) {
            if (active && authErr?.status === 401) {
              clearSession();
              setSession(null);
            }
          }
        }

        if (session) {
          try {
            const rows = await fetchHistory(apiUrl, 30, authToken);
            if (active) {
              setServerHistory(rows);
              setHistoryError('');
            }
          } catch (histErr) {
            if (active) {
              setHistoryError(histErr?.message || 'Gagal mengambil riwayat.');
            }
          }
        }
      } catch {
        if (!active) return;
        setApiStatus('offline');
      }
    })();
    return () => {
      active = false;
    };
  }, [apiUrl, authToken, session]);

  const handleAuthenticated = (newSession) => {
    setSession(newSession);
    setActiveTab('inspect');
    if (apiStatus === 'online') {
      loadHistory(
        apiUrl,
        newSession?.mode === 'colab' ? newSession.accessToken : null
      );
    }
  };

  const handleLogout = () => {
    clearSession();
    setSession(null);
    setServerHistory([]);
    setInspectResult(null);
    setSelectedFile(null);
    revokePreview();
    setPreviewUrl(null);
    setActiveTab('inspect');
    try {
      window.google?.accounts?.id?.disableAutoSelect();
    } catch {
      // Ignore if GIS not loaded
    }
  };

  const handleSelectFile = (file) => {
    revokePreview();
    const url = URL.createObjectURL(file);
    previewUrlRef.current = url;
    setSelectedFile(file);
    setPreviewUrl(url);
    setInspectError('');
    setInspectResult(null);
  };

  const handleResetInspect = () => {
    revokePreview();
    setSelectedFile(null);
    setPreviewUrl(null);
    setInspectError('');
    setInspectResult(null);
  };

  const handleAnalyze = async () => {
    if (!selectedFile || isAnalyzing) return;
    setIsAnalyzing(true);
    setInspectError('');

    try {
      const data = await predictMango(apiUrl, selectedFile, authToken);
      setInspectResult(data);
      setApiStatus('online');
      loadHistory(apiUrl, authToken);
    } catch (err) {
      setInspectError(
        err?.message || 'Terjadi kendala saat menganalisis gambar.'
      );
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleRunDemo = async () => {
    if (isAnalyzing) return;
    setIsAnalyzing(true);
    setInspectError('');

    try {
      const demo = await buildDemoPrediction(selectedFile);
      if (!previewUrl) {
        previewUrlRef.current = demo.gambar_bersih_base64;
        setPreviewUrl(demo.gambar_bersih_base64);
      }
      setInspectResult(demo);
      setDemoHistory((prev) => [
        {
          _isDemo: true,
          inference_id: prev.length + 1,
          image_id: 999,
          kelas: demo.kelas,
          keyakinan: demo.keyakinan,
          grade: demo.mutu.grade,
          skor_mutu: demo.mutu.skor_total,
          perlu_cek_manual: demo.mutu.perlu_cek_manual,
          alasan: demo.mutu.alasan,
          created_at: new Date().toISOString(),
        },
        ...prev,
      ]);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleTabChange = (tabId) => {
    setActiveTab(tabId);
    if (tabId === 'history' && apiStatus === 'online') {
      loadHistory(apiUrl, authToken);
    }
  };

  const combinedHistory = [...demoHistory, ...serverHistory];

  return (
    <div className="flex min-h-dvh justify-center bg-[#ECEAE3]">
      {/* Mobile-first App Frame: full width on phone, 430px centered shell on desktop */}
      <div className="relative flex min-h-dvh w-full max-w-[430px] flex-col bg-[#F7F6F2] sm:my-4 sm:min-h-[calc(100dvh-2rem)] sm:overflow-hidden sm:rounded-[32px] sm:border sm:border-[#DFDDD2] sm:shadow-[0_12px_40px_rgba(23,33,27,0.08)]">
        {!session ? (
          /* Dedicated Pre-App Login / Register Screen */
          <main className="flex-1 overflow-y-auto">
            <AuthView apiUrl={apiUrl} onAuthenticated={handleAuthenticated} />
          </main>
        ) : (
          <>
            {/* Clean User-Facing App Header */}
            <header className="safe-top sticky top-0 z-30 border-b border-[#E4E2D8] bg-[#F7F6F2]/92 px-4 pb-3 backdrop-blur-md">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <img
                    src="/mango-mark.svg"
                    alt="Logo MutuMangga"
                    className="h-9 w-9 rounded-xl shadow-2xs"
                  />
                  <div>
                    <h1 className="text-[15px] font-extrabold tracking-tight text-[#17211B]">
                      MutuMangga
                    </h1>
                    <p className="text-[11px] font-medium text-[#5A665E]">
                      Halo, {session.user.name.split(' ')[0]}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setActiveTab('account')}
                  className="inline-flex min-h-[34px] items-center gap-1.5 rounded-full border border-[#E4E2D8] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#39473E] transition-colors active:scale-95"
                >
                  <span
                    className={`h-2 w-2 rounded-full ${
                      apiStatus === 'online'
                        ? 'bg-[#15803D]'
                        : apiStatus === 'checking'
                        ? 'animate-pulse bg-amber-500'
                        : 'bg-stone-400'
                    }`}
                  />
                  {session.user.role || 'Akun'}
                </button>
              </div>
            </header>

            {/* Scrollable Authenticated App Content */}
            <main className="flex-1 overflow-y-auto px-4 pt-4 pb-24">
              {activeTab === 'inspect' && (
                <InspectView
                  isAnalyzing={isAnalyzing}
                  errorMsg={inspectError}
                  result={inspectResult}
                  selectedFile={selectedFile}
                  previewUrl={previewUrl}
                  onSelectFile={handleSelectFile}
                  onAnalyze={handleAnalyze}
                  onRunDemo={handleRunDemo}
                  onReset={handleResetInspect}
                />
              )}

              {activeTab === 'history' && (
                <HistoryView
                  items={combinedHistory}
                  isLoading={isHistoryLoading}
                  errorMsg={historyError}
                  onRefresh={() => loadHistory(apiUrl, authToken)}
                />
              )}

              {activeTab === 'guide' && <GuideSettingsView />}

              {activeTab === 'account' && (
                <AccountView
                  apiUrl={apiUrl}
                  session={session}
                  historyItems={combinedHistory}
                  onAuthenticated={handleAuthenticated}
                  onSessionUpdated={(updated) => setSession(updated)}
                  onLogout={handleLogout}
                />
              )}
            </main>

            {/* Sticky Bottom Navigation (Mobile Ergonomic - 4 tabs) */}
            <nav
              aria-label="Navigasi utama"
              className="safe-bottom fixed bottom-0 z-30 w-full max-w-[430px] border-t border-[#E4E2D8] bg-white/95 px-2.5 pt-1.5 backdrop-blur-md sm:sticky"
            >
              <div className="grid grid-cols-4 gap-1">
                {[
                  { id: 'inspect', label: 'Periksa', icon: ScanLine },
                  {
                    id: 'history',
                    label: 'Riwayat',
                    icon: History,
                    badge:
                      combinedHistory.length > 0 ? combinedHistory.length : null,
                  },
                  { id: 'guide', label: 'Panduan', icon: BookOpen },
                  {
                    id: 'account',
                    label: 'Akun',
                    icon: UserIcon,
                    dot: true,
                  },
                ].map((tab) => {
                  const Icon = tab.icon;
                  const isActive = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => handleTabChange(tab.id)}
                      className={`relative flex min-h-[50px] flex-col items-center justify-center gap-0.5 rounded-2xl px-1.5 py-1 text-[11px] transition-colors active:scale-95 ${
                        isActive
                          ? 'bg-[#E9F3ED] font-bold text-[#1B4332]'
                          : 'font-medium text-[#5A665E]'
                      }`}
                    >
                      <div className="relative">
                        <Icon
                          className="h-5 w-5"
                          strokeWidth={isActive ? 2.25 : 1.85}
                        />
                        {tab.badge != null && (
                          <span className="absolute -top-1.5 -right-2.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#1B4332] px-1 font-mono text-[9px] font-bold text-white tabular-nums">
                            {tab.badge > 99 ? '99+' : tab.badge}
                          </span>
                        )}
                        {tab.dot && (
                          <span className="absolute -top-0.5 -right-1 h-2 w-2 rounded-full bg-[#15803D] ring-2 ring-white" />
                        )}
                      </div>
                      <span>{tab.label}</span>
                    </button>
                  );
                })}
              </div>
            </nav>
          </>
        )}
      </div>
    </div>
  );
}
