import { useState } from 'react';
import { computeFileHash } from '../hooks/useNotarization';

interface DocumentUploadProps {
  onHashComputed: (hash: string) => void;
}

export default function DocumentUpload({ onHashComputed }: DocumentUploadProps) {
  const [fileName, setFileName] = useState<string>('');
  const [hash, setHash] = useState<string>('');
  const [computing, setComputing] = useState(false);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setFileName(file.name);
    setComputing(true);
    try {
      const h = await computeFileHash(file);
      setHash(h);
      onHashComputed(h);
    } finally {
      setComputing(false);
    }
  };

  return (
    <div className="space-y-2">
      <label className="block text-sm font-medium text-gray-700">
        Upload Trade Documents
      </label>
      <input
        type="file"
        onChange={handleFileChange}
        className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-medium file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
      />
      {computing && <p className="text-sm text-gray-500">Computing SHA-256 hash...</p>}
      {hash && (
        <div className="bg-gray-50 p-3 rounded-md">
          <p className="text-xs text-gray-500">File: {fileName}</p>
          <p className="text-xs font-mono break-all text-gray-700">SHA-256: {hash}</p>
        </div>
      )}
    </div>
  );
}
