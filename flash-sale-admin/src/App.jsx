import React, { useState, useEffect } from 'react';
import { Calendar, Plus, Trash2, Upload, Save, Search, ArrowLeft, AlertCircle, CheckCircle, Clock, Package } from 'lucide-react';

// --- Mock Data ---

const DUMMY_PRODUCTS = [
  { id: 1, sku: 'SKU-001', name: 'Sepatu Lari Nike Air', price: 1500000, stock: 50, image: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=100&h=100&fit=crop' },
  { id: 2, sku: 'SKU-002', name: 'Kemeja Flannel Uniqlo', price: 399000, stock: 120, image: 'https://images.unsplash.com/photo-1596755094514-f87e34085b2c?w=100&h=100&fit=crop' },
  { id: 3, sku: 'SKU-003', name: 'Jam Tangan Casio', price: 750000, stock: 30, image: 'https://images.unsplash.com/photo-1524592094714-0f0654e20314?w=100&h=100&fit=crop' },
  { id: 4, sku: 'SKU-004', name: 'Tas Ransel Eiger', price: 550000, stock: 80, image: 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=100&h=100&fit=crop' },
  { id: 5, sku: 'SKU-005', name: 'Sony WH-1000XM4', price: 4000000, stock: 15, image: 'https://images.unsplash.com/photo-1618366712010-f4ae9c647dcb?w=100&h=100&fit=crop' },
];

// Data awal (Termasuk contoh kasus Live hari ini)
const INITIAL_SESSIONS = [
  { 
    id: 100, 
    title: 'Flash 10.10 (Demo Live)', 
    date: '2026-02-10', // Tanggal hari ini sesuai screenshot Anda
    startTime: '10:00', 
    endTime: '23:59', // Rentang waktu panjang agar terlihat Live
    status: 'Scheduled', // Nanti akan otomatis berubah jadi Live oleh sistem
    productCount: 1 
  },
  { id: 101, title: 'Flash Sale 9.9 Pagi', date: '2023-09-09', startTime: '09:00', endTime: '12:00', status: 'Ended', productCount: 15 },
  { id: 102, title: 'Flash Sale Elektronik', date: '2023-09-10', startTime: '13:00', endTime: '15:00', status: 'Draft', productCount: 5 },
];

// --- Components ---

const Button = ({ children, onClick, variant = 'primary', className = '', disabled = false, icon: Icon, size = 'md' }) => {
  const baseStyle = "flex items-center justify-center rounded-lg font-medium transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-offset-1";
  
  const sizes = {
    sm: "px-3 py-1.5 text-sm",
    md: "px-4 py-2"
  };

  const variants = {
    primary: "bg-orange-600 text-white hover:bg-orange-700 focus:ring-orange-500 disabled:bg-orange-300",
    secondary: "bg-white text-gray-700 border border-gray-300 hover:bg-gray-50 focus:ring-gray-200",
    danger: "bg-red-50 text-red-600 hover:bg-red-100 focus:ring-red-200",
    success: "bg-green-600 text-white hover:bg-green-700 focus:ring-green-500",
  };

  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`${baseStyle} ${sizes[size]} ${variants[variant]} ${className}`}
    >
      {Icon && <Icon size={size === 'sm' ? 14 : 18} className="mr-2" />}
      {children}
    </button>
  );
};

const Card = ({ children, className = '' }) => (
  <div className={`bg-white rounded-xl shadow-sm border border-gray-100 ${className}`}>
    {children}
  </div>
);

const Badge = ({ status }) => {
  const styles = {
    Scheduled: "bg-orange-100 text-orange-700",
    Draft: "bg-gray-100 text-gray-700",
    Live: "bg-green-100 text-green-700 animate-pulse border border-green-200", // Efek pulse untuk Live
    Ended: "bg-red-100 text-red-700"
  };
  
  // Icon kecil untuk status Live
  const isLive = status === 'Live';

  return (
    <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold flex items-center w-fit gap-1 ${styles[status] || styles.Draft}`}>
      {isLive && <span className="w-1.5 h-1.5 rounded-full bg-green-600 animate-ping"/>}
      {status}
    </span>
  );
};

// --- Main App Component ---

export default function FlashSaleAdmin() {
  const [view, setView] = useState('list'); // 'list' | 'create'
  const [sessions, setSessions] = useState(INITIAL_SESSIONS);
  const [notification, setNotification] = useState(null);

  // Form State
  const [formData, setFormData] = useState({
    title: '',
    date: '',
    startTime: '',
    endTime: '',
    products: []
  });

  const [searchQuery, setSearchQuery] = useState('');
  const [showProductModal, setShowProductModal] = useState(false);

  // --- LOGIC BARU: Real-time Status Check ---
  useEffect(() => {
    // Fungsi untuk cek status berdasarkan waktu sekarang
    const updateSessionStatus = () => {
        const now = new Date();

        setSessions(prevSessions => prevSessions.map(session => {
            // Abaikan jika statusnya Draft (karena Draft manual)
            if (session.status === 'Draft') return session;

            // Parse waktu jadwal
            const startDateTime = new Date(`${session.date}T${session.startTime}`);
            const endDateTime = new Date(`${session.date}T${session.endTime}`);

            let newStatus = 'Scheduled';

            if (now > endDateTime) {
                newStatus = 'Ended';
            } else if (now >= startDateTime && now <= endDateTime) {
                newStatus = 'Live';
            }

            // Hanya update jika status berubah agar tidak render ulang berlebihan
            if (session.status !== newStatus) {
                return { ...session, status: newStatus };
            }
            return session;
        }));
    };

    // Jalankan sekali saat load
    updateSessionStatus();

    // Jalankan setiap 1 detik agar real-time
    const interval = setInterval(updateSessionStatus, 1000);
    return () => clearInterval(interval);
  }, []); // Empty dependency array = jalan sekali saat mount

  // --- Helpers ---

  const showNotification = (message, type = 'success') => {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 3000);
  };

  // --- LOGIC BARU: Handle Delete ---
  const handleDeleteSession = (sessionId) => {
      // Konfirmasi sederhana
      if (window.confirm("Apakah Anda yakin ingin menghapus jadwal Flash Sale ini?")) {
          setSessions(prev => prev.filter(s => s.id !== sessionId));
          showNotification("Jadwal berhasil dihapus", "success");
      }
  };

  const handleCreateNew = () => {
    setFormData({
      title: '',
      date: '',
      startTime: '',
      endTime: '',
      products: []
    });
    setView('create');
  };

  const handleAddProduct = (product) => {
    if (formData.products.find(p => p.id === product.id)) {
      showNotification('Produk sudah ada di list!', 'error');
      return;
    }

    const newProductRow = {
      ...product,
      discountPercent: 0,
      flashPrice: product.price,
      allocation: 1,
      error: null
    };

    setFormData(prev => ({
      ...prev,
      products: [...prev.products, newProductRow]
    }));
    setShowProductModal(false);
    showNotification('Produk berhasil ditambahkan');
  };

  const updateProductRow = (id, field, value) => {
    setFormData(prev => ({
      ...prev,
      products: prev.products.map(p => {
        if (p.id !== id) return p;

        let updates = { [field]: value };
        let error = null;

        if (field === 'discountPercent') {
          const discount = parseFloat(value) || 0;
          updates.flashPrice = p.price - (p.price * (discount / 100));
          if (discount < 0 || discount > 99) error = "Diskon tidak valid";
        }

        if (field === 'flashPrice') {
            const fPrice = parseFloat(value) || 0;
            updates.discountPercent = ((p.price - fPrice) / p.price) * 100;
             if (fPrice > p.price) error = "Harga diskon > harga asli!";
        }

        if (field === 'allocation') {
          const alloc = parseInt(value) || 0;
          if (alloc > p.stock) error = `Stok gudang hanya ${p.stock}!`;
          if (alloc <= 0) error = "Alokasi minimal 1";
        }

        return { ...p, ...updates, error };
      })
    }));
  };

  const removeProduct = (id) => {
    setFormData(prev => ({
      ...prev,
      products: prev.products.filter(p => p.id !== id)
    }));
  };

  const handleSave = () => {
    if (!formData.title || !formData.date || formData.products.length === 0) {
      showNotification('Mohon lengkapi data sesi dan minimal 1 produk', 'error');
      return;
    }

    const hasErrors = formData.products.some(p => p.error);
    if (hasErrors) {
      showNotification('Masih ada error pada produk, mohon perbaiki.', 'error');
      return;
    }

    const newSession = {
      id: Date.now(),
      title: formData.title,
      date: formData.date,
      startTime: formData.startTime,
      endTime: formData.endTime,
      status: 'Scheduled', // Nanti otomatis berubah jadi Live jika waktunya pas
      productCount: formData.products.length
    };

    setSessions([newSession, ...sessions]);
    setView('list');
    showNotification('Flash Sale berhasil dijadwalkan!');
  };

  // --- Views ---

  const renderListView = () => {
    // Hitung jumlah sesi live real-time
    const liveCount = sessions.filter(s => s.status === 'Live').length;

    return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Flash Sale Management</h1>
          <p className="text-gray-500">Kelola jadwal dan produk flash sale Anda di sini.</p>
        </div>
        <Button onClick={handleCreateNew} icon={Plus}>Buat Jadwal Baru</Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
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
                 {/* Update Dinamis Jumlah Live */}
                 <p className="text-xl font-bold">{liveCount} Active</p>
             </div>
         </Card>
      </div>

      <Card className="overflow-hidden">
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
            {sessions.map(session => (
              <tr key={session.id} className="hover:bg-gray-50 transition-colors">
                <td className="p-4 font-medium text-gray-800">{session.title}</td>
                <td className="p-4 text-gray-600">{session.date}</td>
                <td className="p-4 text-gray-600 font-mono text-sm">{session.startTime} - {session.endTime}</td>
                <td className="p-4 text-gray-600">{session.productCount} Items</td>
                <td className="p-4"><Badge status={session.status} /></td>
                <td className="p-4 text-right">
                  {/* Disable Edit jika sedang Live (sesuai requirement PRD) */}
                  {session.status !== 'Live' && (
                      <button className="text-gray-400 hover:text-orange-600 mr-2">Edit</button>
                  )}
                  {/* Tombol Hapus sekarang berfungsi */}
                  <button 
                    onClick={() => handleDeleteSession(session.id)}
                    className="text-gray-400 hover:text-red-600"
                  >
                    Hapus
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  )};

  const renderCreateView = () => (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <button onClick={() => setView('list')} className="p-2 hover:bg-gray-100 rounded-full">
            <ArrowLeft size={20} className="text-gray-600" />
          </button>
          <h1 className="text-2xl font-bold text-gray-800">Buat Flash Sale Baru</h1>
        </div>
        <div className="flex space-x-3">
            <Button variant="secondary">Simpan Draft</Button>
            <Button onClick={handleSave} icon={Save}>Publish Flash Sale</Button>
        </div>
      </div>

      {/* Form Details */}
      <Card className="p-6">
        <h3 className="text-lg font-semibold mb-4 flex items-center">
            <Clock size={18} className="mr-2 text-orange-500"/> Detail Jadwal
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Nama Sesi</label>
            <input
              type="text"
              placeholder="Contoh: Flash Sale 10.10 Pagi"
              className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500"
              value={formData.title}
              onChange={(e) => setFormData({...formData, title: e.target.value})}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Tanggal</label>
            <input
              type="date"
              className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500"
              value={formData.date}
              onChange={(e) => setFormData({...formData, date: e.target.value})}
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
             <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Jam Mulai</label>
                <input
                  type="time"
                  className="w-full p-2 border border-gray-300 rounded-lg focus:ring-orange-500 focus:border-orange-500"
                  value={formData.startTime}
                  onChange={(e) => setFormData({...formData, startTime: e.target.value})}
                />
             </div>
             <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Jam Selesai</label>
                <input
                  type="time"
                  className="w-full p-2 border border-gray-300 rounded-lg focus:ring-orange-500 focus:border-orange-500"
                  value={formData.endTime}
                  onChange={(e) => setFormData({...formData, endTime: e.target.value})}
                />
             </div>
          </div>
        </div>
      </Card>

      {/* Product List */}
      <Card className="p-6 min-h-[400px]">
        <div className="flex justify-between items-center mb-6">
            <h3 className="text-lg font-semibold flex items-center">
                <Package size={18} className="mr-2 text-orange-500"/> Produk Terpilih
                <span className="ml-2 bg-orange-100 text-orange-800 text-xs font-bold px-2 py-0.5 rounded-full">
                    {formData.products.length}
                </span>
            </h3>
            <div className="flex space-x-3">
                <Button variant="secondary" icon={Upload}>Import CSV</Button>
                <Button onClick={() => setShowProductModal(true)} icon={Plus}>Tambah Produk</Button>
            </div>
        </div>

        {formData.products.length === 0 ? (
            <div className="text-center py-12 border-2 border-dashed border-gray-200 rounded-lg bg-gray-50">
                <Package className="mx-auto h-12 w-12 text-gray-400" />
                <h3 className="mt-2 text-sm font-medium text-gray-900">Belum ada produk</h3>
                <p className="mt-1 text-sm text-gray-500">Mulai dengan menambahkan produk atau upload CSV.</p>
            </div>
        ) : (
            <div className="overflow-x-auto">
                <table className="w-full text-left">
                    <thead>
                        <tr className="bg-gray-50 text-xs uppercase text-gray-500">
                            <th className="p-3">Produk Info</th>
                            <th className="p-3">Harga Asli</th>
                            <th className="p-3 w-32">Diskon (%)</th>
                            <th className="p-3 w-40">Harga Final</th>
                            <th className="p-3 w-32">Alokasi Stok</th>
                            <th className="p-3 text-center">Aksi</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                        {formData.products.map((item) => (
                            <tr key={item.id} className={item.error ? "bg-red-50" : ""}>
                                <td className="p-3">
                                    <div className="flex items-center space-x-3">
                                        <div className="h-10 w-10 rounded bg-gray-200 bg-cover" style={{backgroundImage: `url(${item.image})`}}></div>
                                        <div>
                                            <p className="text-sm font-medium text-gray-900">{item.name}</p>
                                            <p className="text-xs text-gray-500">{item.sku} • Stock: {item.stock}</p>
                                        </div>
                                    </div>
                                    {item.error && <p className="text-xs text-red-600 mt-1 flex items-center"><AlertCircle size={10} className="mr-1"/>{item.error}</p>}
                                </td>
                                <td className="p-3 text-sm text-gray-500">
                                    Rp {item.price.toLocaleString()}
                                </td>
                                <td className="p-3">
                                    <input
                                        type="number"
                                        className="w-full p-2 border border-gray-300 rounded text-center focus:ring-orange-500 focus:border-orange-500"
                                        value={item.discountPercent}
                                        onChange={(e) => updateProductRow(item.id, 'discountPercent', e.target.value)}
                                    />
                                </td>
                                <td className="p-3">
                                    <div className="relative">
                                        <span className="absolute left-3 top-2 text-gray-400 text-xs">Rp</span>
                                        <input
                                            type="number"
                                            className="w-full pl-8 p-2 border border-gray-300 rounded focus:ring-orange-500 focus:border-orange-500"
                                            value={item.flashPrice}
                                            onChange={(e) => updateProductRow(item.id, 'flashPrice', e.target.value)}
                                        />
                                    </div>
                                </td>
                                <td className="p-3">
                                    <input
                                        type="number"
                                        className="w-full p-2 border border-gray-300 rounded text-center focus:ring-orange-500 focus:border-orange-500"
                                        value={item.allocation}
                                        onChange={(e) => updateProductRow(item.id, 'allocation', e.target.value)}
                                    />
                                    <p className="text-[10px] text-gray-400 mt-1 text-center">Max: {item.stock}</p>
                                </td>
                                <td className="p-3 text-center">
                                    <button onClick={() => removeProduct(item.id)} className="text-red-500 hover:text-red-700 bg-red-50 p-2 rounded-full">
                                        <Trash2 size={16} />
                                    </button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        )}
      </Card>
    </div>
  );

  // --- Modal & Main Render ---

  return (
    <div className="min-h-screen bg-gray-50 font-sans text-gray-900 flex">
      {/* Sidebar - Visual Only */}
      <div className="w-64 bg-white border-r border-gray-200 hidden lg:block flex-shrink-0">
         <div className="p-6 border-b border-gray-100 flex items-center space-x-3">
             {/* 1. Logo Image */}
             <img 
               src="/logo.png" 
               alt="Company Logo" 
               className="h-8 w-auto object-contain"
               onError={(e) => {
                 e.target.onerror = null; 
                 // UPDATED: Placeholder color
                 e.target.src = "https://placehold.co/40x40/DC2626/white?text=L"; 
               }}
             />
             {/* 2. Tulisan Admin Panel */}
             <span className="text-xl font-bold text-gray-800">Admin Panel</span>
         </div>
         <nav className="p-4 space-y-1">
             <div className="px-4 py-2 text-gray-600 hover:bg-gray-50 rounded-lg cursor-pointer">Dashboard</div>
             <div className="px-4 py-2 text-gray-600 hover:bg-gray-50 rounded-lg cursor-pointer">Products</div>
             <div className="px-4 py-2 bg-orange-50 text-orange-700 font-medium rounded-lg cursor-pointer">Flash Sales</div>
             <div className="px-4 py-2 text-gray-600 hover:bg-gray-50 rounded-lg cursor-pointer">Orders</div>
             <div className="px-4 py-2 text-gray-600 hover:bg-gray-50 rounded-lg cursor-pointer">Users</div>
         </nav>
      </div>

      {/* Main Content */}
      <div className="flex-1 overflow-auto">
          {/* Topbar */}
          <header className="bg-white border-b border-gray-200 px-6 py-4 flex justify-between items-center sticky top-0 z-10">
              <div className="flex items-center text-gray-500 text-sm">
                  <span>Home</span> <span className="mx-2">/</span> <span>Marketing</span> <span className="mx-2">/</span> <span className="text-gray-900 font-medium">Flash Sale</span>
              </div>
              <div className="flex items-center space-x-4">
                  <div className="h-8 w-8 bg-gray-200 rounded-full"></div>
                  <span className="text-sm font-medium">Marketing Admin</span>
              </div>
          </header>

          <main className="p-6">
              {notification && (
                  <div className={`fixed top-4 right-4 p-4 rounded-lg shadow-lg z-50 text-white ${notification.type === 'error' ? 'bg-red-500' : 'bg-green-500'}`}>
                      {notification.message}
                  </div>
              )}

              {view === 'list' ? renderListView() : renderCreateView()}
          </main>
      </div>

      {/* Add Product Modal */}
      {showProductModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-2xl overflow-hidden flex flex-col max-h-[90vh]">
            <div className="p-4 border-b border-gray-100 flex justify-between items-center">
                <h3 className="text-lg font-bold">Pilih Produk</h3>
                <button onClick={() => setShowProductModal(false)} className="text-gray-400 hover:text-gray-600">&times;</button>
            </div>
            
            <div className="p-4 border-b border-gray-100 bg-gray-50">
                <div className="relative">
                    <Search className="absolute left-3 top-3 text-gray-400" size={18}/>
                    <input 
                        type="text" 
                        placeholder="Cari nama produk atau SKU..." 
                        className="w-full pl-10 p-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                    />
                </div>
            </div>

            <div className="overflow-y-auto flex-1 p-2">
                {DUMMY_PRODUCTS.filter(p => p.name.toLowerCase().includes(searchQuery.toLowerCase()) || p.sku.toLowerCase().includes(searchQuery.toLowerCase())).map(product => (
                    <div key={product.id} className="flex items-center justify-between p-3 hover:bg-gray-50 rounded-lg border-b border-gray-50 last:border-0">
                        <div className="flex items-center space-x-3">
                             <div className="h-12 w-12 bg-gray-200 rounded bg-cover" style={{backgroundImage: `url(${product.image})`}}></div>
                             <div>
                                 <p className="font-medium text-gray-800">{product.name}</p>
                                 <p className="text-sm text-gray-500">{product.sku} • Stok: {product.stock}</p>
                             </div>
                        </div>
                        <div className="flex items-center space-x-4">
                            <span className="text-sm font-medium text-gray-600">Rp {product.price.toLocaleString()}</span>
                            <Button 
                                size="sm" 
                                variant="secondary" 
                                onClick={() => handleAddProduct(product)}
                                disabled={formData.products.some(p => p.id === product.id)}
                            >
                                {formData.products.some(p => p.id === product.id) ? 'Terpilih' : 'Pilih'}
                            </Button>
                        </div>
                    </div>
                ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}