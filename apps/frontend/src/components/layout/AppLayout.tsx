import React, { useState } from 'react';
import Softphone from '../Softphone';
import { Outlet } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { Topbar } from './Topbar';
import { IncomingCallModal } from '../calls/IncomingCallModal';
import { ActiveCallBanner } from '../calls/ActiveCallBanner';
import { ToastNotification } from '../common/ToastNotification';

export const AppLayout: React.FC = () => {
  const [phoneOpen,setPhoneOpen] = useState(false);
  return (
    <div className="flex h-screen w-screen overflow-hidden bg-slate-950 text-slate-100 font-sans antialiased">
      {/* Sidebar Izquierda */}
      <Sidebar />

      {/* Área Central / Contenido */}
      <div className="flex min-w-0 flex-col flex-1 h-screen overflow-hidden">
        {/* Topbar Superior */}
        <Topbar onPhoneSettings={() => setPhoneOpen(previous => !previous)} />
        <Softphone expanded={phoneOpen} onExpandedChange={setPhoneOpen} />

        {/* Cinta de Llamada Activa Global (Visible en cualquier módulo si hay llamada) */}
        <ActiveCallBanner />

        {/* Contenedor de Páginas */}
        <main className="flex-1 overflow-y-auto bg-slate-950 p-4 md:p-6 custom-scrollbar">
          <Outlet />
        </main>
      </div>

      {/* Modal Global de Llamada Entrante 911 (Misión Crítica) */}
      <IncomingCallModal />

      {/* Notificaciones flotantes tipo Toast */}
      <ToastNotification />
    </div>
  );
};
