import { useState, useEffect, useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { API, AuthContext } from '../App';
import Layout from '../components/Layout';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Package, QrCode, FileText, TrendingUp } from 'lucide-react';

const Dashboard = () => {
  const [stats, setStats] = useState({ total: 0, baik: 0, rusak: 0, kelompok: [] });
  const { user } = useContext(AuthContext);
  const navigate = useNavigate();

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    try {
      const response = await axios.get(`${API}/items`);
      const items = response.data;
      
      const baik = items.filter(i => i.kondisi_barang.toLowerCase().includes('baik')).length;
      const rusak = items.filter(i => i.kondisi_barang.toLowerCase().includes('rusak')).length;
      
      // Count by kelompok
      const kelompokCount = {};
      items.forEach(item => {
        kelompokCount[item.kelompok_barang] = (kelompokCount[item.kelompok_barang] || 0) + 1;
      });
      
      setStats({
        total: items.length,
        baik,
        rusak,
        kelompok: Object.entries(kelompokCount).slice(0, 5)
      });
    } catch (error) {
      console.error('Failed to fetch stats:', error);
    }
  };

  const statCards = [
    {
      title: 'Total Barang',
      value: stats.total,
      icon: Package,
      color: 'from-blue-500 to-cyan-500',
      bgColor: 'bg-blue-50',
      testId: 'total-items-stat'
    },
    {
      title: 'Kondisi Baik',
      value: stats.baik,
      icon: TrendingUp,
      color: 'from-green-500 to-emerald-500',
      bgColor: 'bg-green-50',
      testId: 'good-condition-stat'
    },
    {
      title: 'Perlu Perbaikan',
      value: stats.rusak,
      icon: FileText,
      color: 'from-orange-500 to-red-500',
      bgColor: 'bg-orange-50',
      testId: 'repair-needed-stat'
    }
  ];

  return (
    <Layout>
      <div className="space-y-8" data-testid="dashboard-container">
        {/* Welcome Section */}
        <div className="bg-white rounded-2xl shadow-md p-6 border border-gray-100">
          <h1 className="text-3xl md:text-4xl font-bold text-gray-800 mb-2">
            Selamat Datang, {user?.name}! 👋
          </h1>
          <p className="text-gray-600">Role: <span className="font-semibold capitalize text-purple-600">{user?.role}</span></p>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {statCards.map((stat, idx) => {
            const Icon = stat.icon;
            return (
              <Card key={idx} className="card-hover overflow-hidden border-0 shadow-md" data-testid={stat.testId}>
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-gray-600 mb-1">{stat.title}</p>
                      <p className="text-4xl font-bold text-gray-800">{stat.value}</p>
                    </div>
                    <div className={`w-16 h-16 rounded-2xl bg-gradient-to-br ${stat.color} flex items-center justify-center shadow-lg`}>
                      <Icon className="w-8 h-8 text-white" />
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>

        {/* Quick Actions */}
        <Card className="shadow-md border-0">
          <CardHeader>
            <CardTitle className="text-2xl">Aksi Cepat</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <button
                onClick={() => navigate('/scan')}
                className="p-6 bg-gradient-to-br from-purple-50 to-indigo-50 rounded-xl border-2 border-purple-200 hover:border-purple-400 transition-all group"
                data-testid="quick-scan-button"
              >
                <div className="flex items-center space-x-4">
                  <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-purple-500 to-indigo-500 flex items-center justify-center group-hover:scale-110 transition-transform">
                    <QrCode className="w-6 h-6 text-white" />
                  </div>
                  <div className="text-left">
                    <h3 className="font-semibold text-gray-800 text-lg">Scan QR Code</h3>
                    <p className="text-sm text-gray-600">Pindai barcode barang</p>
                  </div>
                </div>
              </button>

              <button
                onClick={() => navigate('/items')}
                className="p-6 bg-gradient-to-br from-blue-50 to-cyan-50 rounded-xl border-2 border-blue-200 hover:border-blue-400 transition-all group"
                data-testid="quick-view-items-button"
              >
                <div className="flex items-center space-x-4">
                  <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-blue-500 to-cyan-500 flex items-center justify-center group-hover:scale-110 transition-transform">
                    <Package className="w-6 h-6 text-white" />
                  </div>
                  <div className="text-left">
                    <h3 className="font-semibold text-gray-800 text-lg">Lihat Barang</h3>
                    <p className="text-sm text-gray-600">Daftar semua inventaris</p>
                  </div>
                </div>
              </button>
            </div>
          </CardContent>
        </Card>

        {/* Kelompok Barang */}
        {stats.kelompok.length > 0 && (
          <Card className="shadow-md border-0">
            <CardHeader>
              <CardTitle className="text-2xl">Kelompok Barang</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {stats.kelompok.map(([name, count], idx) => (
                  <div key={idx} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg" data-testid={`kelompok-item-${idx}`}>
                    <span className="font-medium text-gray-700">{name}</span>
                    <span className="px-3 py-1 bg-purple-100 text-purple-700 rounded-full text-sm font-semibold">
                      {count} item
                    </span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </Layout>
  );
};

export default Dashboard;