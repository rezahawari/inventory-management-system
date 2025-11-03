import { useState, useEffect, useContext } from 'react';
import axios from 'axios';
import { API, AuthContext } from '../App';
import Layout from '../components/Layout';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '../components/ui/dialog';
import { Card, CardContent } from '../components/ui/card';
import { toast } from 'sonner';
import { Plus, Edit2, Trash2, Search, QrCode } from 'lucide-react';
import ItemForm from '../components/ItemForm';
import ItemDetail from '../components/ItemDetail';

const Items = () => {
  const [items, setItems] = useState([]);
  const [filteredItems, setFilteredItems] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [showDetail, setShowDetail] = useState(false);
  const [selectedItem, setSelectedItem] = useState(null);
  const { user } = useContext(AuthContext);
  const isAdmin = user?.role === 'admin';

  useEffect(() => {
    fetchItems();
  }, []);

  useEffect(() => {
    const filtered = items.filter(item =>
      item.nama_barang.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.kode_barang.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.kelompok_barang.toLowerCase().includes(searchTerm.toLowerCase())
    );
    setFilteredItems(filtered);
  }, [searchTerm, items]);

  const fetchItems = async () => {
    try {
      const response = await axios.get(`${API}/items`);
      setItems(response.data);
    } catch (error) {
      toast.error('Gagal memuat data barang');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Yakin ingin menghapus barang ini?')) return;
    
    try {
      await axios.delete(`${API}/items/${id}`);
      toast.success('Barang berhasil dihapus');
      fetchItems();
    } catch (error) {
      toast.error('Gagal menghapus barang');
    }
  };

  const handleEdit = (item) => {
    setSelectedItem(item);
    setShowForm(true);
  };

  const handleViewDetail = (item) => {
    setSelectedItem(item);
    setShowDetail(true);
  };

  const handleFormClose = () => {
    setShowForm(false);
    setSelectedItem(null);
    fetchItems();
  };

  return (
    <Layout>
      <div className="space-y-6" data-testid="items-container">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <h1 className="text-3xl font-bold text-gray-800">Daftar Barang</h1>
          {isAdmin && (
            <Button
              onClick={() => setShowForm(true)}
              className="bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700"
              data-testid="add-item-button"
            >
              <Plus className="w-4 h-4 mr-2" />
              Tambah Barang
            </Button>
          )}
        </div>

        {/* Search */}
        <Card className="border-0 shadow-md">
          <CardContent className="p-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
              <Input
                type="text"
                placeholder="Cari nama, kode, atau kelompok barang..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10 h-11"
                data-testid="search-input"
              />
            </div>
          </CardContent>
        </Card>

        {/* Items Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredItems.map((item, idx) => (
            <Card key={item.id} className="card-hover border-0 shadow-md overflow-hidden" data-testid={`item-card-${idx}`}>
              <div className="h-2 bg-gradient-to-r from-purple-500 to-indigo-500"></div>
              
              {/* Photo Preview */}
              {item.foto_barang && (
                <div className="relative h-40 bg-gray-100">
                  <img 
                    src={item.foto_barang} 
                    alt={item.nama_barang}
                    className="w-full h-full object-cover"
                  />
                </div>
              )}
              
              <CardContent className="p-5">
                <div className="flex items-start justify-between mb-3">
                  <div className="flex-1">
                    <h3 className="font-bold text-lg text-gray-800 mb-1" data-testid={`item-name-${idx}`}>{item.nama_barang}</h3>
                    <p className="text-sm text-gray-600">Kode: {item.kode_barang}</p>
                  </div>
                  <button
                    onClick={() => handleViewDetail(item)}
                    className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                    data-testid={`view-qr-button-${idx}`}
                  >
                    <QrCode className="w-5 h-5 text-purple-600" />
                  </button>
                </div>
                
                <div className="space-y-2 mb-4">
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">Kelompok:</span>
                    <span className="font-medium text-gray-800">{item.kelompok_barang}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">Kondisi:</span>
                    <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${
                      item.kondisi_barang.toLowerCase().includes('baik') 
                        ? 'bg-green-100 text-green-700' 
                        : 'bg-orange-100 text-orange-700'
                    }`}>
                      {item.kondisi_barang}
                    </span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">Harga:</span>
                    <span className="font-semibold text-purple-600">Rp {item.harga.toLocaleString('id-ID')}</span>
                  </div>
                </div>

                {isAdmin && (
                  <div className="flex gap-2 pt-3 border-t border-gray-100">
                    <Button
                      onClick={() => handleEdit(item)}
                      variant="outline"
                      size="sm"
                      className="flex-1 border-purple-200 text-purple-600 hover:bg-purple-50"
                      data-testid={`edit-item-button-${idx}`}
                    >
                      <Edit2 className="w-4 h-4 mr-1" />
                      Edit
                    </Button>
                    <Button
                      onClick={() => handleDelete(item.id)}
                      variant="outline"
                      size="sm"
                      className="flex-1 border-red-200 text-red-600 hover:bg-red-50"
                      data-testid={`delete-item-button-${idx}`}
                    >
                      <Trash2 className="w-4 h-4 mr-1" />
                      Hapus
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>

        {filteredItems.length === 0 && (
          <div className="text-center py-12">
            <p className="text-gray-500 text-lg">Tidak ada barang ditemukan</p>
          </div>
        )}
      </div>

      {/* Form Dialog */}
      <Dialog open={showForm} onOpenChange={(open) => !open && handleFormClose()}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto" data-testid="item-form-dialog">
          <DialogHeader>
            <DialogTitle>{selectedItem ? 'Edit Barang' : 'Tambah Barang Baru'}</DialogTitle>
          </DialogHeader>
          <ItemForm item={selectedItem} onClose={handleFormClose} />
        </DialogContent>
      </Dialog>

      {/* Detail Dialog */}
      <Dialog open={showDetail} onOpenChange={setShowDetail}>
        <DialogContent className="max-w-lg" data-testid="item-detail-dialog">
          <ItemDetail item={selectedItem} />
        </DialogContent>
      </Dialog>
    </Layout>
  );
};

export default Items;