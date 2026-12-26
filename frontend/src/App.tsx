import { useEffect } from "react";
import { onFullscreenKey } from "./services/fullscreen";
import { ApiPanel } from "./components/ApiPanel";
import { Routes, Route, Navigate } from "react-router-dom";
import { AppLayout } from "./components/layout/AppLayout";
import { HomePage } from "./pages/HomePage";
import { ChatPage } from "./pages/ChatPage";
import { ModelCentrePage } from "./pages/ModelCentrePage";
import { VoiceCentrePage } from "./pages/VoiceCentrePage";
import { SystemCentrePage } from "./pages/SystemCentrePage";
import { SettingsPage } from "./pages/SettingsPage";

export default function App() {
  useEffect(() => {
    window.addEventListener("keydown", onFullscreenKey);
    return () => window.removeEventListener("keydown", onFullscreenKey);
  }, []);

  return (
    <>
      <Routes>
      <Route path="/" element={<AppLayout />}>
        <Route index element={<HomePage />} />
        <Route path="chat" element={<ChatPage />} />
        <Route path="models" element={<ModelCentrePage />} />
        <Route path="voice" element={<VoiceCentrePage />} />
        <Route path="system" element={<SystemCentrePage />} />
        <Route path="settings" element={<SettingsPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
      <ApiPanel />
    </>
  );
}