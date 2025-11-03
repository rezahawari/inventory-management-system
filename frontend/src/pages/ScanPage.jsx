import { useState, useEffect } from 'react';
import { Html5QrcodeScanner } from 'html5-qrcode';
import axios from 'axios';
import { API } from '../App';
import Layout from '../components/Layout';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Dialog, DialogContent } from '../components/ui/dialog';
import ItemDetail from '../components/ItemDetail';
import { toast } from 'sonner';
import { QrCode, Camera } from 'lucide-react';

const ScanPage = () => {
  const [scanning, setScanning] = useState(false);
  const [scannedItem, setScannedItem] = useState(null);
  const [showDetail, setShowDetail] = useState(false);

  useEffect(() => {
    let scanner = null;

    const initScanner = () => {
      scanner = new Html5QrcodeScanner(
        'qr-reader',
        { 
          fps: 10,
          qrbox: { width: 250, height: 250 },
          aspectRatio: 1.0
        },
        false
      );

      scanner.render(onScanSuccess, onScanError);
      setScanning(true);
    };

    const onScanSuccess = async (decodedText) => {
      try {
        const response = await axios.get(`${API}/items/scan/${decodedText}`);
        setScannedItem(response.data);
        setShowDetail(true);
        toast.success('QR Code berhasil dipindai!');
        
        if (scanner) {
          scanner.clear();
          setScanning(false);
        }
      } catch (error) {
        toast.error('Barang tidak ditemukan');
      }
    };

    const onScanError = (error) => {
      // Ignore scanning errors (they happen frequently)
    };

    initScanner();

    return () => {
      if (scanner) {
        scanner.clear().catch(err => console.error('Error clearing scanner:', err));
      }
    };
  }, []);

  const handleDialogClose = () => {
    setShowDetail(false);
    // Restart scanner
    window.location.reload();
  };

  return (
    <Layout>
      <div className="space-y-6" data-testid="scan-page-container">
        <div className="text-center space-y-2">
          <div className="flex items-center justify-center gap-3">
            <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-indigo-500 rounded-xl flex items-center justify-center">
              <QrCode className="w-6 h-6 text-white" />
            </div>
            <h1 className="text-3xl font-bold text-gray-800">Scan QR Code</h1>
          </div>
          <p className="text-gray-600">Arahkan kamera ke QR Code barang untuk melihat detailnya</p>
        </div>

        <Card className="border-0 shadow-lg max-w-2xl mx-auto">
          <CardHeader className="bg-gradient-to-r from-purple-50 to-indigo-50 border-b">
            <CardTitle className="flex items-center gap-2 text-lg">
              <Camera className="w-5 h-5 text-purple-600" />
              Kamera Scanner
            </CardTitle>
          </CardHeader>
          <CardContent className="p-6">
            <div id="qr-reader" className="w-full" data-testid="qr-scanner"></div>
            {scanning && (
              <div className="mt-4 text-center">
                <p className="text-sm text-gray-600">Posisikan QR code di dalam area scan</p>
              </div>
            )}
          </CardContent>
        </Card>

        <div className="max-w-2xl mx-auto bg-blue-50 border border-blue-200 rounded-xl p-4">
          <p className="text-sm text-blue-800">
            <strong>Tips:</strong> Pastikan kamera memiliki izin akses dan QR code terlihat jelas dalam pencahayaan yang baik.
          </p>
        </div>
      </div>

      <Dialog open={showDetail} onOpenChange={handleDialogClose}>
        <DialogContent className="max-w-lg" data-testid="scanned-item-dialog">
          <ItemDetail item={scannedItem} />
        </DialogContent>
      </Dialog>
    </Layout>
  );
};

export default ScanPage;