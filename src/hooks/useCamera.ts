import { useState, useEffect, useRef, useCallback } from 'react';
import { isVirtualCameraLabel } from '@/lib/cv/virtualCamera';

export interface CameraDeviceOption {
  deviceId: string;
  label: string;
  isVirtual: boolean;
}

export interface UseCameraReturn {
  videoRef: React.RefObject<HTMLVideoElement>;
  stream: MediaStream | null;
  isStreaming: boolean;
  isLoading: boolean;
  error: string | null;
  startCamera: (deviceIdOverride?: string) => Promise<boolean>;
  stopCamera: () => void;
  selectCamera: (deviceId: string) => Promise<boolean>;
  devices: CameraDeviceOption[];
  selectedDeviceId: string | null;
  activeDeviceId: string | null;
  activeDeviceLabel: string | null;
}

export function useCamera(): UseCameraReturn {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [isStreaming, setIsStreaming] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [devices, setDevices] = useState<CameraDeviceOption[]>([]);
  const [selectedDeviceId, setSelectedDeviceId] = useState<string | null>(null);
  const [activeDeviceId, setActiveDeviceId] = useState<string | null>(null);
  const [activeDeviceLabel, setActiveDeviceLabel] = useState<string | null>(null);

  const refreshDevices = useCallback(async () => {
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.enumerateDevices) {
      return;
    }
    try {
      const allDevices = await navigator.mediaDevices.enumerateDevices();
      const videoInputs = allDevices
        .filter((d) => d.kind === 'videoinput' && d.deviceId)
        .map((d, idx) => {
          const label = d.label || `Kamera ${idx + 1}`;
          return {
            deviceId: d.deviceId,
            label,
            isVirtual: isVirtualCameraLabel(d.label).isVirtual,
          };
        });
      setDevices(videoInputs);
    } catch {
      // Abaikan jika browser membatasi enumerasi perangkat
    }
  }, []);

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
      setStream(null);
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setActiveDeviceId(null);
    setActiveDeviceLabel(null);
    setIsStreaming(false);
  }, []);

  const startCamera = useCallback(
    async (deviceIdOverride?: string): Promise<boolean> => {
      setIsLoading(true);
      setError(null);

      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
      }

      try {
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
          throw new Error('Peramban web Anda tidak mendukung akses kamera (getUserMedia).');
        }

        const requestedId = deviceIdOverride ?? selectedDeviceId;
        const baseVideo: MediaTrackConstraints = {
          width: { ideal: 1280, min: 640 },
          height: { ideal: 720, min: 480 },
          frameRate: { ideal: 30, max: 60 },
        };

        let mediaStream: MediaStream;
        if (requestedId) {
          try {
            mediaStream = await navigator.mediaDevices.getUserMedia({
              video: { ...baseVideo, deviceId: { exact: requestedId } },
              audio: false,
            });
          } catch (constraintErr: unknown) {
            const name = (constraintErr as Error)?.name;
            if (name === 'OverconstrainedError' || name === 'NotFoundError') {
              mediaStream = await navigator.mediaDevices.getUserMedia({
                video: { ...baseVideo, facingMode: 'user' },
                audio: false,
              });
            } else {
              throw constraintErr;
            }
          }
        } else {
          mediaStream = await navigator.mediaDevices.getUserMedia({
            video: { ...baseVideo, facingMode: 'user' },
            audio: false,
          });
        }

        streamRef.current = mediaStream;
        setStream(mediaStream);

        if (videoRef.current) {
          videoRef.current.srcObject = mediaStream;
          await new Promise<void>((resolve) => {
            if (!videoRef.current) {
              resolve();
              return;
            }
            videoRef.current.onloadedmetadata = () => {
              videoRef.current
                ?.play()
                .catch(() => {})
                .finally(() => {
                  setIsStreaming(true);
                  setIsLoading(false);
                  resolve();
                });
            };
          });
        } else {
          setIsStreaming(true);
          setIsLoading(false);
        }

        const videoTrack = mediaStream.getVideoTracks()[0];
        if (videoTrack) {
          const settings = videoTrack.getSettings();
          const resolvedId = settings.deviceId || requestedId || null;
          setActiveDeviceId(resolvedId);
          setSelectedDeviceId(resolvedId);
          setActiveDeviceLabel(videoTrack.label || null);
        }

        await refreshDevices();
        return true;
      } catch (err: unknown) {
        const e = err as Error;
        let errorMsg = 'Gagal mengakses kamera.';
        if (e.name === 'NotAllowedError' || e.name === 'PermissionDeniedError') {
          errorMsg = 'Izin akses kamera ditolak. Harap izinkan akses kamera pada browser Anda.';
        } else if (e.name === 'NotFoundError' || e.name === 'DevicesNotFoundError') {
          errorMsg = 'Tidak ada perangkat kamera yang ditemukan pada perangkat Anda.';
        } else if (e.name === 'NotReadableError' || e.name === 'TrackStartError') {
          errorMsg = 'Kamera sedang digunakan oleh aplikasi lain (misal Zoom/Meet/OBS).';
        } else {
          errorMsg = e.message || errorMsg;
        }
        setError(errorMsg);
        setIsLoading(false);
        setIsStreaming(false);
        return false;
      }
    },
    [refreshDevices, selectedDeviceId]
  );

  const selectCamera = useCallback(
    async (deviceId: string): Promise<boolean> => {
      setSelectedDeviceId(deviceId);
      if (isStreaming || streamRef.current) {
        return startCamera(deviceId);
      }
      return true;
    },
    [isStreaming, startCamera]
  );

  useEffect(() => {
    refreshDevices();
    const mediaDevices = typeof navigator !== 'undefined' ? navigator.mediaDevices : undefined;
    if (mediaDevices?.addEventListener) {
      mediaDevices.addEventListener('devicechange', refreshDevices);
      return () => mediaDevices.removeEventListener('devicechange', refreshDevices);
    }
  }, [refreshDevices]);

  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
      }
    };
  }, []);

  return {
    videoRef,
    stream,
    isStreaming,
    isLoading,
    error,
    startCamera,
    stopCamera,
    selectCamera,
    devices,
    selectedDeviceId,
    activeDeviceId,
    activeDeviceLabel,
  };
}
