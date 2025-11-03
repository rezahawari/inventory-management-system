import { DialogHeader, DialogTitle } from './ui/dialog';

const ItemDetail = ({ item }) => {
  if (!item) return null;

  const formatDate = (dateStr) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString('id-ID', { year: 'numeric', month: 'long', day: 'numeric' });
  };

  return (
    <div className="space-y-6" data-testid="item-detail">
      <DialogHeader>
        <DialogTitle className="text-2xl">Detail Barang</DialogTitle>
      </DialogHeader>

      {/* Photo */}
      {item.foto_barang && (
        <div className="rounded-xl overflow-hidden border-2 border-gray-200">
          <img 
            src={item.foto_barang} 
            alt={item.nama_barang}
            className="w-full h-64 object-cover"
            data-testid="detail-photo"
          />
        </div>
      )}

      {/* QR Code */}
      {item.barcode_image && (
        <div className="flex justify-center p-6 bg-gray-50 rounded-xl">
          <img src={item.barcode_image} alt="QR Code" className="w-48 h-48" data-testid="qr-code-image" />
        </div>
      )}

      {/* Details */}
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
          <div className="col-span-2">
            <p className="text-gray-600 mb-1">Nama Barang</p>
            <p className="font-semibold text-lg text-gray-800" data-testid="detail-nama-barang">{ item.nama_barang}</p>
          </div>
          
          <div>
            <p className="text-gray-600 mb-1">Kode Barang</p>
            <p className="font-medium text-gray-800">{item.kode_barang}</p>
          </div>
          
          <div>
            <p className="text-gray-600 mb-1">No Aset</p>
            <p className="font-medium text-gray-800">{item.no_aset}</p>
          </div>
          
          <div>
            <p className="text-gray-600 mb-1">Kelompok</p>
            <p className="font-medium text-gray-800">{item.kelompok_barang}</p>
          </div>
          
          <div>
            <p className="text-gray-600 mb-1">Tahun Anggaran</p>
            <p className="font-medium text-gray-800">{item.tahun_anggaran}</p>
          </div>
          
          <div>
            <p className="text-gray-600 mb-1">Merk</p>
            <p className="font-medium text-gray-800">{item.merk}</p>
          </div>
          
          <div>
            <p className="text-gray-600 mb-1">Type</p>
            <p className="font-medium text-gray-800">{item.type}</p>
          </div>
          
          <div className="col-span-2">
            <p className="text-gray-600 mb-1">Tanggal Perolehan</p>
            <p className="font-medium text-gray-800">{formatDate(item.tanggal_perolehan)}</p>
          </div>
          
          <div>
            <p className="text-gray-600 mb-1">Harga</p>
            <p className="font-semibold text-purple-600 text-lg">Rp {item.harga.toLocaleString('id-ID')}</p>
          </div>
          
          <div>
            <p className="text-gray-600 mb-1">Kondisi</p>
            <span className={`inline-block px-3 py-1 rounded-full text-sm font-semibold ${
              item.kondisi_barang.toLowerCase().includes('baik') 
                ? 'bg-green-100 text-green-700' 
                : 'bg-orange-100 text-orange-700'
            }`}>
              {item.kondisi_barang}
            </span>
          </div>
          
          <div>
            <p className="text-gray-600 mb-1">Ruang</p>
            <p className="font-medium text-gray-800">{item.ruang}</p>
          </div>
          
          <div>
            <p className="text-gray-600 mb-1">Pemegang</p>
            <p className="font-medium text-gray-800">{item.pemegang_barang}</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ItemDetail;