import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ConfirmationProvider } from './context/ConfirmationContext';
import { CADProvider } from './context/CADContext';
import { AppLayout } from './components/layout/AppLayout';

import { LoginPage } from './pages/LoginPage';
import { DashboardPage } from './pages/DashboardPage';
import { IncidentsPage } from './pages/IncidentsPage';
import { IncidentDetailPage } from './pages/IncidentDetailPage';
import { MapPage } from './pages/MapPage';
import { UnitsPage } from './pages/UnitsPage';
import { UnitDetailPage } from './pages/UnitDetailPage';
import { OperatorsPage } from './pages/OperatorsPage';
import { CallsPage } from './pages/CallsPage';
import { ActiveCallPage } from './pages/ActiveCallPage';
import { HistoryPage } from './pages/HistoryPage';
import { ReportsPage } from './pages/ReportsPage';
import { UsersPage } from './pages/UsersPage';
import { SettingsPage } from './pages/SettingsPage';
import { SystemPage } from './pages/SystemPage';

const ProtectedRoute = ({ children, roles = ['ADMIN', 'SUPERVISOR', 'OPERATOR'] }: { children: React.ReactNode; roles?: string[] }) => {
  const { isAuthenticated, user, logout } = useAuth();
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  if (!user) return null;
  if (!roles.includes(user.role)) return <div className="p-8 text-slate-300">Tu cuenta no tiene acceso a esta sección. Las cuentas de unidad deben usar la app móvil.<button className="block mt-4 text-blue-400" onClick={logout}>Cerrar sesión</button></div>;
  return <>{children}</>;
};

function App() {
  return (
    <AuthProvider>
      <ConfirmationProvider>
      <CADProvider>
        <BrowserRouter>
          <Routes>
            {/* Ruta Pública */}
            <Route path="/login" element={<LoginPage />} />

            {/* Rutas Protegidas del Centro de Control CAD */}
            <Route
              path="/"
              element={
                <ProtectedRoute>
                  <AppLayout />
                </ProtectedRoute>
              }
            >
              <Route index element={<Navigate to="/dashboard" replace />} />
              <Route path="dashboard" element={<DashboardPage />} />
              <Route path="calls" element={<CallsPage />} />
              <Route path="calls/active/:id" element={<ActiveCallPage />} />
              <Route path="incidents" element={<IncidentsPage />} />
              <Route path="incidents/:id" element={<IncidentDetailPage />} />
              <Route path="map" element={<MapPage />} />
              <Route path="units" element={<UnitsPage />} />
              <Route path="units/:id" element={<UnitDetailPage />} />
              <Route path="operators" element={<OperatorsPage />} />
              <Route path="history" element={<ProtectedRoute roles={['ADMIN', 'SUPERVISOR']}><HistoryPage /></ProtectedRoute>} />
              <Route path="reports" element={<ProtectedRoute roles={['ADMIN', 'SUPERVISOR']}><ReportsPage /></ProtectedRoute>} />
              <Route path="users" element={<ProtectedRoute roles={['ADMIN']}><UsersPage /></ProtectedRoute>} />
              <Route path="settings" element={<ProtectedRoute roles={['ADMIN']}><SettingsPage /></ProtectedRoute>} />
              <Route path="system" element={<ProtectedRoute roles={['ADMIN']}><SystemPage /></ProtectedRoute>} />
            </Route>

            {/* Fallback */}
            <Route path="*" element={<Navigate to="/dashboard" replace />} />
          </Routes>
        </BrowserRouter>
      </CADProvider>
      </ConfirmationProvider>
    </AuthProvider>
  );
}

export default App;
