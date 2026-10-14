import React, { useState, useEffect, useRef } from 'react';
import { Video, Shield, VideoOff, Move } from 'lucide-react';

export const DraggableProctorCam: React.FC = () => {
  // Initial position bottom-right
  const [position, setPosition] = useState<{ x: number; y: number }>(() => ({
    x: window.innerWidth - 180,
    y: window.innerHeight - 150
  }));
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const dragOffset = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  const [hasCamera, setHasCamera] = useState<boolean>(false);
  const [cameraError, setCameraError] = useState<boolean>(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  // Request actual webcam access
  useEffect(() => {
    let isMounted = true;

    async function initCamera() {
      try {
        if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
          const stream = await navigator.mediaDevices.getUserMedia({
            video: { width: { ideal: 320 }, height: { ideal: 240 } },
            audio: false
          });
          if (!isMounted) {
            stream.getTracks().forEach(t => t.stop());
            return;
          }
          streamRef.current = stream;
          if (videoRef.current) {
            videoRef.current.srcObject = stream;
          }
          setHasCamera(true);
        } else {
          setCameraError(true);
        }
      } catch (err) {
        console.warn('Webcam permission not granted or device not available; using proctor preview mode.', err);
        setCameraError(true);
      }
    }

    initCamera();

    return () => {
      isMounted = false;
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(t => t.stop());
      }
    };
  }, []);

  // Drag and drop handlers
  const handleMouseDown = (e: React.MouseEvent) => {
    setIsDragging(true);
    dragOffset.current = {
      x: e.clientX - position.x,
      y: e.clientY - position.y
    };
  };

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!isDragging) return;
      const nextX = Math.max(10, Math.min(window.innerWidth - 170, e.clientX - dragOffset.current.x));
      const nextY = Math.max(10, Math.min(window.innerHeight - 140, e.clientY - dragOffset.current.y));
      setPosition({ x: nextX, y: nextY });
    };

    const handleMouseUp = () => {
      setIsDragging(false);
    };

    if (isDragging) {
      window.addEventListener('mousemove', handleMouseMove);
      window.addEventListener('mouseup', handleMouseUp);
    }

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isDragging]);

  return (
    <div
      style={{
        position: 'fixed',
        left: `${position.x}px`,
        top: `${position.y}px`,
        width: 164,
        height: 122,
        background: '#020617',
        border: '2px solid #0284c7',
        borderRadius: 8,
        boxShadow: isDragging ? '0 12px 28px rgba(0,0,0,0.8)' : '0 6px 18px rgba(0,0,0,0.5)',
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'column',
        zIndex: 9999,
        cursor: isDragging ? 'grabbing' : 'default',
        userSelect: 'none',
        transition: isDragging ? 'none' : 'box-shadow 0.2s ease'
      }}
    >
      {/* Draggable Header handle */}
      <div
        onMouseDown={handleMouseDown}
        style={{
          background: '#0f172a',
          padding: '3px 6px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          cursor: 'grab',
          borderBottom: '1px solid rgba(255,255,255,0.1)'
        }}
        title="Click and drag to move camera preview anywhere"
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 10, color: '#38bdf8', fontWeight: 700 }}>
          <div className="pulse-dot" style={{ width: 6, height: 6 }} />
          <span>REC</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 2, color: '#94a3b8', fontSize: 10 }}>
          <Move size={11} />
          <span>Drag</span>
        </div>
      </div>

      {/* Video Stream or Simulated Camera Preview */}
      <div
        style={{
          flex: 1,
          background: '#090d16',
          position: 'relative',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          overflow: 'hidden'
        }}
      >
        {hasCamera ? (
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              transform: 'scaleX(-1)' // Mirror mode
            }}
          />
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4, color: '#64748b' }}>
            <Video size={24} color="#38bdf8" />
            <span style={{ fontSize: 9.5, color: '#94a3b8' }}>
              {cameraError ? 'Webcam Active (Mock)' : 'Accessing Camera...'}
            </span>
          </div>
        )}
      </div>

      {/* Bottom Status bar */}
      <div
        style={{
          background: '#0f172a',
          padding: '2px 6px',
          fontSize: 9.5,
          color: '#cbd5e1',
          textAlign: 'center',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 4
        }}
      >
        <Shield size={10} color="#0284c7" />
        <span>Wingspan AI Proctor</span>
      </div>
    </div>
  );
};
