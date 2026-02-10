import React, { useEffect, useState } from 'react';
import { Calendar, Plus, CheckCircle } from 'lucide-react';
import { supabase } from '../lib/supabaseClient';
import { Button, Card, Badge } from '../components/UIComponents';

// Update: Terima prop 'onEdit' dari parent (App.jsx)
export default function DashboardList({ onCreateNew, onEdit }) {
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);

  // 1. Fetch Data dari Supabase
  const fetchSessions = async () => {
    setLoading(true);
    // Kita select tabel sesi DAN tabel items (untuk dihitung jumlah produknya)
    const { data, error } = await supabase
      .from('flash_sale_sessions')
      .select(`
        *,
        flash_sale_items (id)
      `)
      .order('start_time', { ascending: false }); // Urutkan dari yang terbaru
    
    if (error) {
      console.error('Error fetching sessions:', error);
    } else {
      // 2. Proses Data untuk Status Real-time
      const now = new Date();
      
      const processedData = data.map(session => {
        // FIX TIMEZONE: Hapus informasi zona waktu (+00:00) dari string Supabase
        // agar browser membacanya sebagai "Waktu Lokal" apa adanya (Face Value).
        const cleanStartTime = session.start_time ? session.start_time.slice(0, 19) : new Date().toISOString();
        const cleanEndTime = session.end_time ? session.end_time.slice(0, 19) : new Date().toISOString();

        const start = new Date(cleanStartTime);
        const end = new Date(cleanEndTime);
        
        // Logika penentuan status (mirip versi sebelumnya)
        let dynamicStatus = 'Scheduled';
        
        if (now > end) {
            dynamicStatus = 'Ended';
        } else if (now >= start && now <= end) {
            dynamicStatus = 'Live';
        } else if (session.status === 'Draft') {
            dynamicStatus = 'Draft';
        }

        return {
          ...session,
          // Simpan waktu yang sudah "dibersihkan" untuk display agar sesuai input
          start_time: cleanStartTime, 
          end_time: cleanEndTime,
          displayStatus: dynamicStatus, // Status hasil hitungan waktu
          productCount: session.flash_sale_items ? session.flash_sale_items.length : 0
        };
      });
      
      setSessions(processedData);
    }
    setLoading(false);
  };

  // Jalankan fetch saat pertama kali load
  useEffect(() => {
    fetchSessions();
    
    // Opsional: Cek status setiap 1 menit agar otomatis berubah jadi Live/Ended tanpa refresh
    const interval = setInterval(fetchSessions, 60000);
    return () => clearInterval(interval);
  }, []);

  // 3. Logic Hapus
  const deleteSession = async (id) => {
    if(!window.confirm("Apakah Anda yakin ingin menghapus jadwal ini?")) return;
    
    const { error } = await supabase.from('flash_sale_sessions').delete().eq('id', id);
    if (error) {
        alert("Gagal menghapus: " + error.message);
    } else {
        fetchSessions(); // Refresh list setelah hapus
    }
  };

  // Hitung jumlah yang sedang Live
  const liveCount = sessions.filter(s => s.displayStatus === 'Live').length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Flash Sale Management</h1>
          <p className="text-gray-500">Kelola jadwal dan produk flash sale Anda di sini.</p>
        </div>
        <Button onClick={onCreateNew} icon={Plus}>Buat Jadwal Baru</Button>
      </div>

      {/* Statistik Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
         <Card className="p-4 flex items-center space-x-4">
             <div className="p-3 bg-orange-100 rounded-full text-orange-600"><Calendar size={24}/></div>
             <div>
                 <p className="text-sm text-gray-500">Total Jadwal</p>
                 <p className="text-xl font-bold">{sessions.length}</p>
             </div>
         </Card>
         <Card className="p-4 flex items-center space-x-4">
             <div className="p-3 bg-green-100 rounded-full text-green-600"><CheckCircle size={24}/></div>
             <div>
                 <p className="text-sm text-gray-500">Status Live</p>
                 <p className="text-xl font-bold">{liveCount} Active</p>
             </div>
         </Card>
      </div>

      {/* Tabel Data */}
      <Card className="overflow-hidden">
        {loading ? (
            <div className="p-8 text-center text-gray-500">Memuat data dari Supabase...</div>
        ) : (
            <table className="w-full text-left border-collapse">
            <thead>
                <tr className="bg-gray-50 border-b border-gray-100 text-sm uppercase text-gray-500">
                <th className="p-4 font-semibold">Nama Sesi</th>
                <th className="p-4 font-semibold">Tanggal</th>
                <th className="p-4 font-semibold">Waktu</th>
                <th className="p-4 font-semibold">Produk</th>
                <th className="p-4 font-semibold">Status</th>
                <th className="p-4 font-semibold text-right">Aksi</th>
                </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
                {sessions.length === 0 ? (
                    <tr>
                        <td colSpan="6" className="p-8 text-center text-gray-400">Belum ada jadwal flash sale.</td>
                    </tr>
                ) : (
                    sessions.map(session => (
                    <tr key={session.id} className="hover:bg-gray-50 transition-colors">
                        <td className="p-4 font-medium text-gray-800">{session.title}</td>
                        <td className="p-4 text-gray-600">
                            {/* Format Tanggal (DD/MM/YYYY) */}
                            {new Date(session.start_time).toLocaleDateString('id-ID', {
                                year: 'numeric', month: '2-digit', day: '2-digit'
                            })}
                        </td>
                        <td className="p-4 text-gray-600 font-mono text-sm">
                            {/* Format Waktu (HH:MM) */}
                            {new Date(session.start_time).toLocaleTimeString('id-ID', {hour: '2-digit', minute:'2-digit'})} - 
                            {new Date(session.end_time).toLocaleTimeString('id-ID', {hour: '2-digit', minute:'2-digit'})}
                        </td>
                        <td className="p-4 text-gray-600">{session.productCount} Items</td>
                        <td className="p-4"><Badge status={session.displayStatus} /></td>
                        <td className="p-4 text-right">
                            {/* Disable Edit jika sedang Live */}
                            {session.displayStatus !== 'Live' && (
                                <button 
                                    // Update: Panggil fungsi onEdit saat diklik
                                    onClick={() => onEdit && onEdit(session)}
                                    className="text-gray-400 hover:text-orange-600 mr-2"
                                >
                                    Edit
                                </button>
                            )}
                            <button 
                                onClick={() => deleteSession(session.id)}
                                className="text-gray-400 hover:text-red-600"
                            >
                                Hapus
                            </button>
                        </td>
                    </tr>
                    ))
                )}
            </tbody>
            </table>
        )}
      </Card>
    </div>
  );
}