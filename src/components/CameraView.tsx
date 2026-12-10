import React from 'react';
import {
  Sun,
  Layers,
  ShieldCheck,
  Loader2,
  Scan,
  ScanFace,
  Eye,
  ArrowRight,
  ArrowLeft,
  CheckCircle2,
  Camera,
} from 'lucide-react';
import { MIN_Z_VARIANCE_THRESHOLD } from '@/lib/cv/depthVariance';
import { ActiveLivenessStatus } from '@/lib/cv/activeLiveness';
import { CameraDeviceOption } from '@/hooks/useCamera';

interface CameraViewProps {
  videoRef: React.RefObject<HTMLVideoElement>;
  canvasRef: React.RefObject<HTMLCanvasElement>;
  isStreaming: boolean;
  isLoadingCamera: boolean;
  isModelLoading: boolean;
  faceDetected: boolean;
  currentVariance: number;
  currentLuminance: number;
  luminanceStatus: 'TOO_DARK' | 'OPTIMAL' | 'TOO_BRIGHT';
  is3DLiveCurrent: boolean;
  isScanning: boolean;
  scanProgress: number;
  activeChallenge?: ActiveLivenessStatus | null;
  hasAccessory?: boolean;
  accessoryDetails?: string[];
  accessoryReason?: string | null;
  errorMessage?: string | null;
  onStartCamera?: () => void;
  onStartScan?: () => void;
  canStartScan?: boolean;
  cameraDevices?: CameraDeviceOption[];
  selectedCameraId?: string | null;
  onSelectCamera?: (deviceId: string) => void;
}

export const CameraView: React.FC<CameraViewProps> = ({
  videoRef,
  canvasRef,
  isStreaming,
  isLoadingCamera,
  isModelLoading,
  faceDetected,
  currentVariance,
  currentLuminance,
  luminanceStatus,
  is3DLiveCurrent,
  hasAccessory = false,
  accessoryDetails = [],
  accessoryReason = null,
  isScanning,
  scanProgress,
  activeChallenge = null,
  errorMessage,
  onStartCamera,
  onStartScan,
  canStartScan = true,
  cameraDevices = [],
  selectedCameraId = null,
  onSelectCamera,
}) => {
  const challengeLabel = !activeChallenge
    ? `Memindai (${scanProgress}%)...`
    : activeChallenge.step === 'FRONTAL_CALIBRATION'
    ? 'Tatap lurus ke kamera (kalibrasi AI)...'
    : activeChallenge.step === 'BLINK'
    ? 'Kedipkan kedua mata Anda 1 kali'
    : activeChallenge.step === 'TURN_RIGHT'
    ? 'Tengokkan wajah sedikit ke kanan'
    : activeChallenge.step === 'TURN_LEFT'
    ? 'Tengokkan wajah sedikit ke kiri'
    : 'Hadapkan wajah kembali ke depan...';

  return (
    <div className="flex flex-col h-full justify-between">
      {/* Right Column Header & Camera Selector */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-xl sm:text-2xl font-bold text-[#2B0E17] tracking-tight">
          Pratinjau verifikasi
        </h3>

        {cameraDevices.length > 0 && onSelectCamera && (
          <div className="flex items-center gap-1.5 max-w-full sm:max-w-[260px]">
            <Camera className="w-3.5 h-3.5 text-[#7B2E46] shrink-0" aria-hidden="true" />
            <label htmlFor="camera-device-select" className="sr-only">
              Pilih perangkat kamera
            </label>
            <select
              id="camera-device-select"
              value={selectedCameraId || ''}
              disabled={isScanning || isLoadingCamera}
              onChange={(e) => onSelectCamera(e.target.value)}
              className="w-full min-w-0 truncate rounded-xl border border-[#7B2E46]/25 bg-[#F7EFE8] px-2.5 py-1.5 text-xs font-medium text-[#2B0E17] transition-colors hover:border-[#7B2E46]/45 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7B2E46] disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {!selectedCameraId && (
                <option value="" disabled>
                  Pilih kamera fisik...
                </option>
              )}
              {cameraDevices.map((dev) => (
                <option key={dev.deviceId} value={dev.deviceId} disabled={dev.isVirtual}>
                  {dev.isVirtual ? `${dev.label} (Virtual - Diblokir)` : dev.label}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* Main Viewport Container */}
      <div className="relative w-full aspect-[4/3] sm:aspect-[16/11] rounded-[24px] overflow-hidden border border-[#7B2E46]/15 flex items-center justify-center bg-[#F5EAE1] shadow-xl">
        <video
          ref={videoRef}
          playsInline
          muted
          autoPlay
          className={`absolute inset-0 w-full h-full object-cover -scale-x-100 transition-opacity duration-300 ${
            isStreaming ? 'opacity-100' : 'opacity-0'
          }`}
        />

        <canvas
          ref={canvasRef}
          className="absolute inset-0 w-full h-full object-cover -scale-x-100 pointer-events-none z-10"
        />

        {/* Ambient Vignette during Streaming */}
        {isStreaming && (
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-black/30 pointer-events-none z-15" />
        )}

        {/* Center Face Alignment Guide Oval (When Streaming) */}
        {isStreaming && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-20">
            <div
              className={`w-[52%] h-[74%] sm:w-[46%] sm:h-[76%] rounded-[48%] border-2 border-dashed ${
                isScanning
                  ? 'border-rose-400 animate-pulse scale-[1.02] shadow-[0_0_25px_rgba(225,29,72,0.45)]'
                  : hasAccessory
                  ? 'border-rose-500 shadow-[0_0_20px_rgba(244,63,94,0.4)]'
                  : faceDetected
                  ? is3DLiveCurrent
                    ? 'border-emerald-400/90 shadow-[0_0_25px_rgba(16,185,129,0.35)]'
                    : 'border-amber-400/80'
                  : 'border-white/40'
              } transition-all duration-300 relative flex items-center justify-center`}
            >
              <div className="absolute -left-3 top-1/2 -translate-y-1/2 w-3.5 h-0.5 bg-rose-500/70" />
              <div className="absolute -right-3 top-1/2 -translate-y-1/2 w-3.5 h-0.5 bg-rose-500/70" />

              {isScanning && (
                <div className="absolute inset-x-0 h-1 bg-gradient-to-r from-transparent via-rose-400 to-transparent shadow-[0_0_16px_#f43f5e] animate-scan-line" />
              )}
            </div>
          </div>
        )}

        {/* Top HUD Metrics when streaming */}
        {isStreaming && (
          <div className="absolute top-4 inset-x-4 flex items-center justify-between pointer-events-none z-30">
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-white/20 bg-black/60 backdrop-blur-md text-xs font-medium text-white/95">
              {isModelLoading ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-rose-400" />
                  <span>Memuat Face Mesh...</span>
                </>
              ) : isScanning ? (
                <>
                  {activeChallenge?.step === 'BLINK' ? (
                    <Eye className="w-3.5 h-3.5 text-rose-200" />
                  ) : activeChallenge?.step === 'TURN_RIGHT' ? (
                    <ArrowRight className="w-3.5 h-3.5 text-rose-200" />
                  ) : activeChallenge?.step === 'TURN_LEFT' ? (
                    <ArrowLeft className="w-3.5 h-3.5 text-rose-200" />
                  ) : (
                    <Scan className="w-3.5 h-3.5 text-rose-200 animate-spin motion-reduce:animate-none" />
                  )}
                  <span>{challengeLabel}</span>
                </>
              ) : hasAccessory ? (
                <span className="text-rose-300 font-semibold">Lepas {accessoryDetails.join(' & ') || 'Kacamata'}</span>
              ) : faceDetected ? (
                is3DLiveCurrent ? (
                  <>
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Wajah 3D Alami</span>
                  </>
                ) : (
                  <>
                    <Layers className="w-3.5 h-3.5 text-amber-400" />
                    <span>Menganalisis Kontur...</span>
                  </>
                )
              ) : (
                <span>Posisikan Wajah</span>
              )}
            </div>

            <div className="flex items-center gap-2">
              <div className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-black/60 border border-white/20 backdrop-blur-md text-xs text-rose-200">
                <Sun className="w-3.5 h-3.5 text-amber-300" />
                <span className="font-mono text-[11px] font-semibold">{currentLuminance} Lux</span>
              </div>

              <div className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-black/60 border border-white/20 backdrop-blur-md text-xs text-rose-200">
                <Layers className="w-3.5 h-3.5 text-rose-400" />
                <span className="text-[10px] text-rose-300/80 font-mono">σ²:</span>
                <span
                  className={`font-mono text-[11px] font-bold ${
                    currentVariance >= MIN_Z_VARIANCE_THRESHOLD ? 'text-emerald-400' : 'text-amber-400'
                  }`}
                >
                  {currentVariance.toFixed(5)}
                </span>
              </div>
            </div>
          </div>
        )}

        {/* When Camera is NOT streaming - Warm Cream Style with Deep Maroon Accents */}
        {!isStreaming && (
          <div className="flex flex-col items-center justify-center p-6 text-center z-20">
            {/* Soft Circular Glow Badge with ScanFace Icon */}
            <div className="w-16 h-16 rounded-full bg-[#7B2E46]/10 border border-[#7B2E46]/20 flex items-center justify-center text-[#7B2E46] mb-4 shadow-sm">
              {isLoadingCamera ? (
                <Loader2 className="w-7 h-7 animate-spin text-[#7B2E46]" />
              ) : (
                <ScanFace className="w-7 h-7" />
              )}
            </div>

            <h4 className="text-base sm:text-lg font-bold text-[#2B0E17] tracking-tight">
              {isLoadingCamera ? 'Sedang membuka kamera...' : 'Kamera belum dimulai'}
            </h4>
            <p className="text-xs text-[#7A4B58] mt-1 max-w-xs font-medium">
              {isLoadingCamera
                ? 'Harap izinkan akses webcam pada peramban Anda.'
                : 'Lengkapi data diri di sebelah kiri, lalu klik "Lanjut ke pemindaian".'}
            </p>

            {errorMessage && (
              <p className="text-xs text-[#B91C1C] mt-3 font-semibold">{errorMessage}</p>
            )}
          </div>
        )}

        {/* Active Liveness Challenge Guide Overlay */}
        {isStreaming && isScanning && activeChallenge && (
          <div className="absolute bottom-4 inset-x-4 flex flex-col items-center gap-2 pointer-events-none z-30">
            <div className="px-4 py-2 rounded-2xl bg-[#1F0A10]/90 border border-white/25 text-white shadow-lg flex items-center gap-2 text-xs sm:text-sm font-bold">
              {activeChallenge.step === 'BLINK' && <Eye className="w-4 h-4 text-rose-300 shrink-0" />}
              {activeChallenge.step === 'TURN_RIGHT' && (
                <ArrowRight className="w-4 h-4 text-rose-300 shrink-0" />
              )}
              {activeChallenge.step === 'TURN_LEFT' && (
                <ArrowLeft className="w-4 h-4 text-rose-300 shrink-0" />
              )}
              <span>{challengeLabel}</span>
            </div>

            <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-black/70 border border-white/15 text-[11px] font-semibold">
              {[
                { key: 'blink', label: 'Kedip', done: activeChallenge.blinkDetected },
                { key: 'right', label: 'Kanan', done: activeChallenge.turnRightDetected },
                { key: 'left', label: 'Kiri', done: activeChallenge.turnLeftDetected },
              ].map((item) => (
                <span
                  key={item.key}
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full ${
                    item.done ? 'bg-emerald-500/25 text-emerald-300' : 'text-white/75'
                  }`}
                >
                  {item.done && <CheckCircle2 className="w-3 h-3 text-emerald-400" />}
                  <span>{item.label}</span>
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Scan Progress Bar */}
        {isScanning && (
          <div className="absolute bottom-0 inset-x-0 h-1.5 bg-black/60 z-30">
            <div
              className="h-full bg-gradient-to-r from-rose-600 via-rose-500 to-emerald-400 transition-all duration-100 ease-out shadow-[0_0_12px_#f43f5e]"
              style={{ width: `${scanProgress}%` }}
            />
          </div>
        )}
      </div>

      {/* Viewport Bottom Hint / Status */}
      {isStreaming && (
        <div className="mt-4 flex items-center gap-2.5 p-3.5 rounded-2xl bg-[#F5EAE1]/90 border border-[#7B2E46]/15">
          <div
            className={`w-2.5 h-2.5 rounded-full shrink-0 ${
              hasAccessory
                ? 'bg-amber-600'
                : isScanning
                ? 'bg-rose-500 animate-ping'
                : faceDetected
                ? 'bg-emerald-600'
                : 'bg-[#7B2E46] animate-pulse'
            }`}
          />
          <span className="text-xs text-[#4A1A28] font-medium leading-relaxed">
            {isScanning
              ? `${challengeLabel} Ikuti instruksi kedip mata dan tengok kanan-kiri di layar.`
              : hasAccessory
              ? accessoryReason || 'Lepas kacamata atau masker penutup muka untuk melanjutkan verifikasi.'
              : faceDetected
              ? 'Wajah terdeteksi dan siap. Tekan tombol "Mulai Pemindaian Liveness" di formulir untuk memverifikasi.'
              : 'Arahkan wajah Anda ke dalam oval panduan kamera.'}
          </span>
        </div>
      )}
    </div>
  );
};
