import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { DashboardLayout } from './layouts/DashboardLayout';
import { LandingPage } from './pages/LandingPage';
import { ArchitecturePage, PlatformPage, PublicAgentsPage } from './pages/PublicSubPages';
import { LoginPage } from './pages/LoginPage';
import { DashboardOverviewPage } from './pages/DashboardOverviewPage';
import { IncidentsPage } from './pages/IncidentsPage';
import { IncidentDetailPage } from './pages/IncidentDetailPage';
import {
  DashboardAgentsPage,
  EvaluationPage,
  PostmortemsPage,
  RunbooksPage,
  ServicesPage,
  SettingsPage,
} from './pages/DashboardSubPages';

export const App: React.FC = () => {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/platform" element={<PlatformPage />} />
          <Route path="/architecture" element={<ArchitecturePage />} />
          <Route path="/agents" element={<PublicAgentsPage />} />
          <Route path="/login" element={<LoginPage />} />

          <Route path="/dashboard" element={<DashboardLayout />}>
            <Route index element={<DashboardOverviewPage />} />
            <Route path="incidents" element={<IncidentsPage />} />
            <Route path="incidents/:id" element={<IncidentDetailPage />} />
            <Route path="investigation" element={<IncidentDetailPage />} />
            <Route path="agents" element={<DashboardAgentsPage />} />
            <Route path="services" element={<ServicesPage />} />
            <Route path="runbooks" element={<RunbooksPage />} />
            <Route path="postmortems" element={<PostmortemsPage />} />
            <Route path="evaluation" element={<EvaluationPage />} />
            <Route path="settings" element={<SettingsPage />} />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
};

export default App;
