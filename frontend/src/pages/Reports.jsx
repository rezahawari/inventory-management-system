import { useState, useEffect } from 'react';
import axios from 'axios';
import { API } from '../App';
import Layout from '../components/Layout';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { toast } from 'sonner';
import { FileText, Download } from 'lucide-react';

const Reports = () => {
  const [items, setItems] = useState([]);
  const [kelompokFilter, setKelompokFilter] = useState('all');
  const [tahunFilter, setTahunFilter] = useState('all');
  const [kelompokOptions, setKelompokOptions] = useState([]);
  const [tahunOptions, setTahunOptions] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchItems();
  }, []);

  const fetchItems = async () => {
    try {
      const response = await axios.get(`${API}/items`);
      setItems(response.data);
      
      // Extract unique kelompok and tahun
      const kelompok = [...new Set(response.data.map(i => i.kelompok_barang))];
      const tahun = [...new Set(response.data.map(i => i.tahun_anggaran))];
      
      setKelompokOptions(kelompok);
      setTahunOptions(tahun.sort((a, b) => b - a));
    } catch (error) {
      toast.error('Gagal memuat data');
    }
  };

  const handleExport = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (kelompokFilter !== 'all') params.append('kelompok_barang', kelompokFilter);
      if (tahunFilter !== 'all') params.append('tahun_anggaran', tahunFilter);
      
      const response = await axios.get(`${API}/reports/export?${params.toString()}`, {
        responseType: 'blob'
      });
      
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', 'laporan_inventaris.pdf');
      document.body.appendChild(link);
      link.click();
      link.remove();
      
      toast.success('Laporan berhasil diunduh!');
    } catch (error) {
      toast.error('Gagal mengunduh laporan');
    } finally {
      setLoading(false);
    }
  };

  const filteredItems = items.filter(item => {
    if (kelompokFilter !== 'all' && item.kelompok_barang !== kelompokFilter) return false;
    if (tahunFilter !== 'all' && item.tahun_anggaran !== parseInt(tahunFilter)) return false;
    return true;
  });

  return (
    <Layout>
      <div className="space-y-6" data-testid="reports-container">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 bg-gradient-to-br from-green-500 to-emerald-500 rounded-xl flex items-center justify-center">
            <FileText className="w-6 h-6 text-white" />
          </div>
          <h1 className="text-3xl font-bold text-gray-800">Laporan Inventaris</h1>
        </div>

        {/* Filters */}
        <Card className="border-0 shadow-md">
          <CardHeader>
            <CardTitle>Filter Laporan</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-700">Kelompok Barang</label>
                <Select value={kelompokFilter} onValueChange={setKelompokFilter}>
                  <SelectTrigger data-testid="kelompok-filter">
                    <SelectValue placeholder="Pilih kelompok" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Semua Kelompok</SelectItem>
                    {kelompokOptions.map((k, idx) => (
                      <SelectItem key={idx} value={k}>{k}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-700">Tahun Anggaran</label>
                <Select value={tahunFilter} onValueChange={setTahunFilter}>
                  <SelectTrigger data-testid="tahun-filter">
                    <SelectValue placeholder="Pilih tahun" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Semua Tahun</SelectItem>
                    {tahunOptions.map((t, idx) => (
                      <SelectItem key={idx} value={t.toString()}>{t}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="flex items-end">
                <Button
                  onClick={handleExport}
                  disabled={loading}
                  className="w-full bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 h-10"
                  data-testid="export-pdf-button"
                >
                  <Download className="w-4 h-4 mr-2" />
                  {loading ? 'Mengunduh...' : 'Export PDF'}
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Preview */}
        <Card className="border-0 shadow-md">
          <CardHeader>
            <CardTitle>Preview Data ({filteredItems.length} items)</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b-2 border-gray-200">
                    <th className="text-left p-3 font-semibold text-gray-700">No</th>
                    <th className="text-left p-3 font-semibold text-gray-700">Nama Barang</th>
                    <th className="text-left p-3 font-semibold text-gray-700">Kode</th>
                    <th className="text-left p-3 font-semibold text-gray-700">Kelompok</th>
                    <th className="text-left p-3 font-semibold text-gray-700">Tahun</th>
                    <th className="text-right p-3 font-semibold text-gray-700">Harga</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredItems.map((item, idx) => (
                    <tr key={item.id} className="border-b border-gray-100 hover:bg-gray-50" data-testid={`report-row-${idx}`}>
                      <td className="p-3 text-gray-600">{idx + 1}</td>
                      <td className="p-3 text-gray-800 font-medium">{item.nama_barang}</td>
                      <td className="p-3 text-gray-600">{item.kode_barang}</td>
                      <td className="p-3 text-gray-600">{item.kelompok_barang}</td>
                      <td className="p-3 text-gray-600">{item.tahun_anggaran}</td>
                      <td className="p-3 text-right text-gray-800 font-semibold">Rp {item.harga.toLocaleString('id-ID')}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
};

export default Reports;