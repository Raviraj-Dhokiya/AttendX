import { useEffect, useRef, useState } from 'react';
import { studentAPI } from '../../api';
import { QrCode, CheckCircle, XCircle, Loader2, Camera } from 'lucide-react';
import toast from 'react-hot-toast';

export default function QRScannerPage() {
  const [scanning, setScanning] = useState(false);
  const [status, setStatus] = useState('idle'); // idle | scanning | submitting | success | error
  const [message, setMessage] = useState('');
  const html5QrRef = useRef(null);
  const isProcessingRef = useRef(false);

  const stopScanner = async () => {
    if (html5QrRef.current) {
      try {
        const state = html5QrRef.current.getState();
        if (state === 2) {
          await html5QrRef.current.stop();
        }
      } catch (e) {
        console.warn('Scanner stop warning:', e);
      }
      html5QrRef.current = null;
    }
    setScanning(false);
  };

  const startScanner = async () => {
    setStatus('scanning');
    setMessage('');
    setScanning(true);
    isProcessingRef.current = false;

    try {
      const { Html5Qrcode } = await import('html5-qrcode');
      const html5Qr = new Html5Qrcode('qr-reader');
      html5QrRef.current = html5Qr;

      await html5Qr.start(
        { facingMode: 'environment' },
        { fps: 10, qrbox: { width: 250, height: 250 } },
        async (decodedText) => {
          if (isProcessingRef.current) return;
          isProcessingRef.current = true;
          try { await stopScanner(); } catch (e) { /* ignore */ }
          await handleScan(decodedText);
        },
        () => {}
      );
    } catch (err) {
      console.error('Scanner start error:', err);
      await stopScanner();
      setStatus('error');
      setMessage(
        err.toString().includes('NotAllowedError')
          ? 'Camera access denied. Please allow camera permission in your browser settings.'
          : err.toString().includes('NotFoundError')
          ? 'No camera found. Please use a device with a camera.'
          : 'Camera access failed. Please allow camera access and try again.'
      );
    }
  };

  const handleScan = async (text) => {
    setStatus('submitting');
    try {
      let payload;
      try {
        payload = JSON.parse(text);
      } catch {
        throw new Error('Invalid QR code. This is not a valid attendance QR code.');
      }

      if (!payload.sessionId || !payload.token) {
        throw new Error('Invalid QR code format. Please scan the QR displayed by your faculty.');
      }

      let latitude = null, longitude = null, accuracy = null;
      try {
        const pos = await new Promise((resolve, reject) =>
          navigator.geolocation.getCurrentPosition(resolve, reject, { timeout: 10000, enableHighAccuracy: true })
        );
        latitude = pos.coords.latitude;
        longitude = pos.coords.longitude;
        accuracy = pos.coords.accuracy;
      } catch {
        // GPS failed – backend handles this
      }

      const { data } = await studentAPI.markAttendance({
        sessionId: payload.sessionId,
        token: payload.token,
        latitude,
        longitude,
        accuracy,
      });

      setStatus('success');
      setMessage(data.message || 'Attendance marked successfully!');
      toast.success('Attendance marked!');
    } catch (err) {
      console.error('Mark attendance error:', err);
      setStatus('error');
      const msg = err.response?.data?.message || err.message || 'Failed to mark attendance';
      setMessage(msg);
      toast.error(msg);
    }
  };

  useEffect(() => {
    return () => { stopScanner(); };
  }, []);

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Mark Attendance</h1>
        <p className="page-subtitle">Scan the QR code displayed by your faculty to mark attendance</p>
      </div>

      <div className="max-w-md mx-auto">
        <div className="card p-6 text-center">
          {status === 'idle' && (
            <div>
              <div className="w-20 h-20 rounded-2xl bg-primary-50 flex items-center justify-center mx-auto mb-6">
                <QrCode className="w-10 h-10 text-primary-600" />
              </div>
              <h2 className="font-semibold text-slate-800 mb-2">Ready to Scan</h2>
              <p className="text-sm text-slate-500 mb-6 leading-relaxed">
                Click the button below to open your camera and scan the QR code shown by your faculty.
                Make sure you are in the classroom for GPS verification.
              </p>
              <button id="start-scan-btn" onClick={startScanner} className="btn-primary btn-lg w-full">
                <Camera className="w-5 h-5" /> Open Camera & Scan QR
              </button>
            </div>
          )}

          {status === 'scanning' && (
            <div>
              <p className="text-sm font-medium text-slate-700 mb-4">Point your camera at the QR code</p>
              <div id="qr-reader" className="mx-auto rounded-lg overflow-hidden" style={{ width: '100%', maxWidth: 300 }} />
              <button onClick={() => { stopScanner(); setStatus('idle'); }} className="btn-secondary mt-4">Cancel</button>
            </div>
          )}

          {status === 'submitting' && (
            <div className="py-8">
              <Loader2 className="w-12 h-12 animate-spin text-primary-500 mx-auto mb-4" />
              <p className="text-sm font-medium text-slate-700">Verifying attendance...</p>
              <p className="text-xs text-slate-400 mt-1">Checking GPS location and session validity</p>
            </div>
          )}

          {status === 'success' && (
            <div className="py-4">
              <CheckCircle className="w-16 h-16 text-success-500 mx-auto mb-4" />
              <h2 className="text-lg font-semibold text-success-700 mb-2">Attendance Marked!</h2>
              <p className="text-sm text-slate-500 mb-6">{message}</p>
              <button onClick={() => setStatus('idle')} className="btn-secondary">
                Scan Another QR
              </button>
            </div>
          )}

          {status === 'error' && (
            <div className="py-4">
              <XCircle className="w-16 h-16 text-danger-500 mx-auto mb-4" />
              <h2 className="text-lg font-semibold text-danger-700 mb-2">Failed</h2>
              <p className="text-sm text-slate-600 mb-6 leading-relaxed">{message}</p>
              <button id="retry-scan-btn" onClick={() => setStatus('idle')} className="btn-secondary">
                Try Again
              </button>
            </div>
          )}
        </div>

        <div className="mt-4 card p-4">
          <h3 className="text-sm font-semibold text-slate-700 mb-2">How it works</h3>
          <ol className="text-sm text-slate-500 space-y-1.5 list-decimal list-inside">
            <li>Faculty starts an attendance session in their portal</li>
            <li>A QR code appears on the faculty's screen (refreshes every 60s)</li>
            <li>Scan the QR code using this scanner</li>
            <li>Your GPS location is automatically verified</li>
            <li>Attendance is recorded instantly</li>
          </ol>
        </div>
      </div>
    </div>
  );
}
