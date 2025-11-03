import { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { API } from '../App';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from './ui/dialog';
import { toast } from 'sonner';
import Webcam from 'react-webcam';
import { Camera, Upload, X } from 'lucide-react';

const ItemForm = ({ item, onClose }) => {
  const [formData, setFormData] = useState({
    nama_barang: '',
    kode_barang: '',
    tahun_anggaran: new Date().getFullYear(),
    no_aset: '',
    kelompok_barang: '',
    merk: '',
    type: '',
    tanggal_perolehan: new Date().toISOString().split('T')[0],
    harga: 0,
    ruang: '',
    kondisi_barang: 'Baik',
    pemegang_barang: '',
    foto_barang: ''
  });
  const [loading, setLoading] = useState(false);
  const [showCamera, setShowCamera] = useState(false);
  const [capturedPhoto, setCapturedPhoto] = useState(null);
  const webcamRef = useRef(null);

  useEffect(() => {
    if (item) {
      setFormData({
        nama_barang: item.nama_barang,
        kode_barang: item.kode_barang,
        tahun_anggaran: item.tahun_anggaran,
        no_aset: item.no_aset,
        kelompok_barang: item.kelompok_barang,
        merk: item.merk,
        type: item.type,
        tanggal_perolehan: item.tanggal_perolehan,
        harga: item.harga,
        ruang: item.ruang,
        kondisi_barang: item.kondisi_barang,
        pemegang_barang: item.pemegang_barang,
        foto_barang: item.foto_barang || ''
      });
      if (item.foto_barang) {
        setCapturedPhoto(item.foto_barang);
      }
    }
  }, [item]);

  const capturePhoto = () => {
    const imageSrc = webcamRef.current.getScreenshot();
    setCapturedPhoto(imageSrc);
    setFormData(prev => ({ ...prev, foto_barang: imageSrc }));
    setShowCamera(false);
    toast.success('Foto berhasil diambil!');
  };

  const handleFileUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64String = reader.result;
        setCapturedPhoto(base64String);
        setFormData(prev => ({ ...prev, foto_barang: base64String }));
        toast.success('Foto berhasil diunggah!');
      };
      reader.readAsDataURL(file);
    }
  };

  const removePhoto = () => {
    setCapturedPhoto(null);
    setFormData(prev => ({ ...prev, foto_barang: '' }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      if (item) {
        await axios.put(`${API}/items/${item.id}`, formData);
        toast.success('Barang berhasil diperbarui');
      } else {
        await axios.post(`${API}/items`, formData);
        toast.success('Barang berhasil ditambahkan');
      }
      onClose();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Terjadi kesalahan');
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4" data-testid="item-form">
      {/* Photo Section */}
      <div className="space-y-3">
        <label className="text-sm font-medium">Foto Barang</label>
        
        {capturedPhoto ? (
          <div className="relative">
            <img 
              src={capturedPhoto} 
              alt="Foto Barang" 
              className="w-full h-48 object-cover rounded-lg border-2 border-gray-200"
              data-testid="captured-photo"
            />
            <button
              type="button"
              onClick={removePhoto}
              className="absolute top-2 right-2 p-2 bg-red-500 text-white rounded-full hover:bg-red-600 shadow-lg"
              data-testid="remove-photo-button"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3">
            <Button
              type="button"
              onClick={() => setShowCamera(true)}
              variant="outline"
              className="h-24 border-2 border-dashed border-purple-300 hover:border-purple-500 hover:bg-purple-50"
              data-testid="open-camera-button"
            >
              <div className="text-center">
                <Camera className="w-6 h-6 mx-auto mb-1 text-purple-600" />
                <span className="text-sm">Ambil Foto</span>
              </div>
            </Button>
            
            <label className="cursor-pointer">
              <div className="h-24 border-2 border-dashed border-blue-300 hover:border-blue-500 hover:bg-blue-50 rounded-lg flex flex-col items-center justify-center transition-colors">
                <Upload className="w-6 h-6 mb-1 text-blue-600" />
                <span className="text-sm text-blue-600">Upload Foto</span>
              </div>
              <input
                type="file"
                accept="image/*"
                onChange={handleFileUpload}
                className="hidden"
                data-testid="upload-photo-input"
              />
            </label>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-2">
          <label className="text-sm font-medium">Nama Barang *</label>
          <Input
            value={formData.nama_barang}
            onChange={(e) => handleChange('nama_barang', e.target.value)}
            required
            data-testid="form-nama-barang"
          />
        </div>
        <div className="space-y-2">
          <label className="text-sm font-medium">Kode Barang *</label>
          <Input
            value={formData.kode_barang}
            onChange={(e) => handleChange('kode_barang', e.target.value)}
            required
            data-testid="form-kode-barang"
          />
        </div>
        <div className="space-y-2">
          <label className="text-sm font-medium">Tahun Anggaran *</label>
          <Input
            type="number"
            value={formData.tahun_anggaran}
            onChange={(e) => handleChange('tahun_anggaran', parseInt(e.target.value))}
            required
            data-testid="form-tahun-anggaran"
          />
        </div>
        <div className="space-y-2">
          <label className="text-sm font-medium">No Aset *</label>
          <Input
            value={formData.no_aset}
            onChange={(e) => handleChange('no_aset', e.target.value)}
            required
            data-testid="form-no-aset"
          />
        </div>
        <div className="space-y-2">
          <label className="text-sm font-medium">Kelompok Barang *</label>
          <Input
            value={formData.kelompok_barang}
            onChange={(e) => handleChange('kelompok_barang', e.target.value)}
            required
            placeholder="Elektronik, Mebel, dll"
            data-testid="form-kelompok-barang"
          />
        </div>
        <div className="space-y-2">
          <label className="text-sm font-medium">Merk *</label>
          <Input
            value={formData.merk}
            onChange={(e) => handleChange('merk', e.target.value)}
            required
            data-testid="form-merk"
          />
        </div>
        <div className="space-y-2">
          <label className="text-sm font-medium">Type *</label>
          <Input
            value={formData.type}
            onChange={(e) => handleChange('type', e.target.value)}
            required
            data-testid="form-type"
          />
        </div>
        <div className="space-y-2">
          <label className="text-sm font-medium">Tanggal Perolehan *</label>
          <Input
            type="date"
            value={formData.tanggal_perolehan}
            onChange={(e) => handleChange('tanggal_perolehan', e.target.value)}
            required
            data-testid="form-tanggal-perolehan"
          />
        </div>
        <div className="space-y-2">
          <label className="text-sm font-medium">Harga (Rp) *</label>
          <Input
            type="number"
            value={formData.harga}
            onChange={(e) => handleChange('harga', parseFloat(e.target.value))}
            required
            data-testid="form-harga"
          />
        </div>
        <div className="space-y-2">
          <label className="text-sm font-medium">Ruang *</label>
          <Input
            value={formData.ruang}
            onChange={(e) => handleChange('ruang', e.target.value)}
            required
            placeholder="Ruang Server, Ruang Kepala, dll"
            data-testid="form-ruang"
          />
        </div>
        <div className="space-y-2">
          <label className="text-sm font-medium">Kondisi Barang *</label>
          <Select value={formData.kondisi_barang} onValueChange={(val) => handleChange('kondisi_barang', val)}>
            <SelectTrigger data-testid="form-kondisi-barang">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="Baik">Baik</SelectItem>
              <SelectItem value="Rusak Ringan">Rusak Ringan</SelectItem>
              <SelectItem value="Rusak Berat">Rusak Berat</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <label className="text-sm font-medium">Pemegang Barang *</label>
          <Input
            value={formData.pemegang_barang}
            onChange={(e) => handleChange('pemegang_barang', e.target.value)}
            required
            data-testid="form-pemegang-barang"
          />
        </div>
      </div>

      <div className="flex gap-3 pt-4">
        <Button
          type="button"
          variant="outline"
          onClick={onClose}
          className="flex-1"
          data-testid="form-cancel-button"
        >
          Batal
        </Button>
        <Button
          type="submit"
          disabled={loading}
          className="flex-1 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700"
          data-testid="form-submit-button"
        >
          {loading ? 'Menyimpan...' : item ? 'Perbarui' : 'Tambah'}
        </Button>
      </div>

      {/* Camera Modal */}
      <Dialog open={showCamera} onOpenChange={setShowCamera}>
        <DialogContent className="max-w-2xl" data-testid="camera-dialog">
          <DialogHeader>
            <DialogTitle>Ambil Foto Barang</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="relative bg-black rounded-lg overflow-hidden">
              <Webcam
                ref={webcamRef}
                audio={false}
                screenshotFormat="image/jpeg"
                className="w-full"
                videoConstraints={{
                  width: 1280,
                  height: 720,
                  facingMode: "environment"
                }}
              />
            </div>
            <div className="flex gap-3">
              <Button
                type="button"
                onClick={() => setShowCamera(false)}
                variant="outline"
                className="flex-1"
              >
                Batal
              </Button>
              <Button
                type="button"
                onClick={capturePhoto}
                className="flex-1 bg-gradient-to-r from-purple-600 to-indigo-600"
                data-testid="capture-photo-button"
              >
                <Camera className="w-4 h-4 mr-2" />
                Ambil Foto
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </form>
  );
};

export default ItemForm;