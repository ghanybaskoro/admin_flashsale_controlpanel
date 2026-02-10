import React, { useState } from 'react';
import Sidebar from './components/Sidebar';
import Header from './components/Header'; // <-- 1. Import Header
import DashboardList from './pages/DashboardList';
import CreateSession from './pages/CreateSession';

export default function App() {
  const [activeMenu, setActiveMenu] = useState('Flash Sales');
  const [view, setView] = useState('list'); 
  const [editingSession, setEditingSession] = useState(null); 

  // Fungsi pindah ke mode Edit
  const handleEdit = (session) => {
    setEditingSession(session); 
    setView('create');          
  };

  // Fungsi pindah ke mode Buat Baru
  const handleCreateNew = () => {
    setEditingSession(null);    
    setView('create');
  }

  return (
    <div className="min-h-screen bg-gray-50 font-sans text-gray-900 flex">
      {/* Sidebar Kiri */}
      <Sidebar activeMenu={activeMenu} setActiveMenu={setActiveMenu} />
      
      {/* Area Konten Utama */}
      <div className="flex-1 flex flex-col h-screen overflow-hidden">
        
        {/* 2. Pasang Header di Sini */}
        <Header />

        {/* Konten Halaman (Scrollable) */}
        <main className="flex-1 overflow-auto p-6">
          {activeMenu === 'Flash Sales' ? (
            <>
              {view === 'list' && (
                <DashboardList 
                    onCreateNew={handleCreateNew} 
                    onEdit={handleEdit} 
                />
              )}
              {view === 'create' && (
                <CreateSession 
                    onBack={() => setView('list')} 
                    initialData={editingSession} 
                />
              )}
            </>
          ) : (
            <div className="p-10 text-center text-gray-400">
              Menu {activeMenu} belum tersedia.
            </div>
          )}
        </main>
      </div>
    </div>
  );
}