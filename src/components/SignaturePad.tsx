import SignatureCanvas from 'react-signature-canvas';
import { useRef, useState } from 'react';

interface SignaturePadProps {
  label: string;
  onSave: (dataUrl: string) => void;
  onClear: () => void;
}

export function SignaturePad({ label, onSave, onClear }: SignaturePadProps) {
  const [mode, setMode] = useState<'draw' | 'upload'>('draw');
  const [isSigned, setIsSigned] = useState(false);
  const [uploadedImage, setUploadedImage] = useState<string | null>(null);
  const sigCanvas = useRef<SignatureCanvas>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const clear = () => {
    if (mode === 'draw') {
      sigCanvas.current?.clear();
    } else {
      setUploadedImage(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
    setIsSigned(false);
    onClear();
  };

  const save = () => {
    if (mode === 'draw' && sigCanvas.current && !sigCanvas.current.isEmpty()) {
      setIsSigned(true);
      onSave(sigCanvas.current.getTrimmedCanvas().toDataURL('image/png'));
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const result = reader.result as string;
        setUploadedImage(result);
        setIsSigned(true);
        onSave(result);
      };
      reader.readAsDataURL(file);
    }
  };

  return (
    <div className="signature-pad-container">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
        <label>{label}</label>
        {isSigned && <span style={{ color: 'var(--success)', fontSize: '0.75rem' }}>✓ Captured</span>}
      </div>

      <div className="mode-toggle">
        <button
          type="button"
          className={mode === 'draw' ? 'active' : ''}
          onClick={() => { setMode('draw'); clear(); }}
        >
          Draw
        </button>
        <button
          type="button"
          className={mode === 'upload' ? 'active' : ''}
          onClick={() => { setMode('upload'); clear(); }}
        >
          Upload Image
        </button>
      </div>

      <div className="pad-wrapper">
        {mode === 'draw' ? (
          <SignatureCanvas
            ref={sigCanvas}
            penColor="black"
            canvasProps={{
              className: 'sigCanvas',
              width: 350,
              height: 150
            }}
            onEnd={save}
          />
        ) : (
          <div className="upload-area">
            {uploadedImage ? (
              <img src={uploadedImage} alt="Signature" style={{ maxHeight: '140px', maxWidth: '100%', objectFit: 'contain' }} />
            ) : (
              <div onClick={() => fileInputRef.current?.click()} style={{ cursor: 'pointer', height: '100%', width: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: '#64748b' }}>
                <span style={{ fontWeight: 500 }}>Click to Upload Signature</span>
                <span style={{ fontSize: '0.75rem', marginTop: '4px' }}>(PNG, JPG)</span>
              </div>
            )}
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileUpload}
              accept="image/png, image/jpeg, image/jpg"
              style={{ display: 'none' }}
            />
          </div>
        )}
      </div>
      <button type="button" onClick={clear} className="btn-clear">
        {mode === 'draw' ? 'Clear Signature' : 'Remove Image'}
      </button>

      <style>{`
        .signature-pad-container {
          margin-bottom: 1.5rem;
        }
        .signature-pad-container label {
          font-size: 0.875rem;
          font-weight: 500;
        }
        .mode-toggle {
            display: flex;
            gap: 1rem;
            margin-bottom: 0.5rem;
            border-bottom: 1px solid var(--border);
        }
        .mode-toggle button {
            background: none;
            border: none;
            font-size: 0.875rem;
            padding: 0.5rem 0.75rem;
            cursor: pointer;
            color: #64748b;
            border-bottom: 2px solid transparent;
            margin-bottom: -1px;
            transition: all 0.2s;
        }
        .mode-toggle button:hover {
            color: var(--primary);
        }
        .mode-toggle button.active {
            color: var(--primary);
            border-bottom-color: var(--primary);
            font-weight: 600;
        }
        .pad-wrapper {
            border: 1px solid var(--border);
            border-radius: 0.375rem;
            background: #fdfdfd;
            height: 150px;
            overflow: hidden;
            display: flex;
            align-items: center;
            justify-content: center;
        }
        .upload-area {
            width: 100%;
            height: 100%;
            display: flex;
            align-items: center;
            justify-content: center;
        }
        .upload-area:hover {
            background-color: #f8fafc;
        }
        .sigCanvas {
          width: 100%;
          height: 100%;
        }
        .btn-clear {
          font-size: 0.75rem;
          color: var(--error);
          background: none;
          margin-top: 0.5rem;
          text-decoration: underline;
          cursor: pointer;
          border: none;
          padding: 0;
        }
      `}</style>
    </div>
  );
}
