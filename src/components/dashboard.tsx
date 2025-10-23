'use client';

import type { FileTransfer, FilePriority, FileStatus } from '@/lib/types';
import { useState, useEffect, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Wand2 } from 'lucide-react';
import { FileTransferList } from './file-transfer-list';
import { ConnectionStatus } from './connection-status';
import { OptimizeModal } from './optimize-modal';

const initialFiles: FileTransfer[] = [
  {
    id: '1',
    name: 'Research_Data_Q4.zip',
    size: 256 * 1024 * 1024,
    progress: 0,
    speed: 0,
    eta: Infinity,
    status: 'Queued',
    priority: 'high',
    chunks: { total: 256, transferred: 0 },
    fileType: 'archive',
  },
  {
    id: '2',
    name: 'Sattelite_Images_Region_B.tiff',
    size: 120 * 1024 * 1024,
    progress: 0,
    speed: 0,
    eta: Infinity,
    status: 'Queued',
    priority: 'medium',
    chunks: { total: 120, transferred: 0 },
    fileType: 'image',
  },
  {
    id: '3',
    name: 'clinic-patient-records.mov',
    size: 50 * 1024 * 1024,
    progress: 0,
    speed: 0,
    eta: Infinity,
    status: 'Queued',
    priority: 'high',
    chunks: { total: 50, transferred: 0 },
    fileType: 'video',
  },
  {
    id: '4',
    name: 'Deployment_Script_v3.sh',
    size: 5 * 1024 * 1024,
    progress: 0,
    speed: 0,
    eta: Infinity,
    status: 'Queued',
    priority: 'low',
    chunks: { total: 5, transferred: 0 },
    fileType: 'document',
  },
];

const priorityOrder: Record<FilePriority, number> = { high: 1, medium: 2, low: 3 };

export function Dashboard() {
  const [files, setFiles] = useState<FileTransfer[]>(initialFiles);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const updateFile = useCallback((id: string, newProps: Partial<FileTransfer>) => {
    setFiles((prevFiles) =>
      prevFiles.map((f) => (f.id === id ? { ...f, ...newProps } : f))
    );
  }, []);

  useEffect(() => {
    const interval = setInterval(() => {
      let activeTransfer = files.find((f) => f.status === 'Uploading');

      if (!activeTransfer) {
        const sortedQueue = [...files]
          .filter((f) => f.status === 'Queued')
          .sort((a, b) => priorityOrder[a.priority] - priorityOrder[b.priority]);
        
        if (sortedQueue.length > 0) {
          activeTransfer = sortedQueue[0];
          updateFile(activeTransfer.id, { status: 'Uploading' });
        }
      }

      if (activeTransfer && activeTransfer.status === 'Uploading') {
        const currentFile = files.find(f => f.id === activeTransfer!.id)!;
        
        const randomSpeed = Math.random() * 1.5 + 0.5; // Simulate speed fluctuation 0.5 - 2.0 MB/s
        const chunkSize = 1024 * 1024; // 1MB chunks
        const progressIncrement = (chunkSize / currentFile.size) * 100;
        const newProgress = Math.min(currentFile.progress + progressIncrement, 100);
        const remainingSize = currentFile.size * (1 - newProgress / 100);
        const newEta = remainingSize / (randomSpeed * 1024 * 1024);

        if (newProgress >= 100) {
          updateFile(currentFile.id, {
            progress: 100,
            status: 'Verifying',
            speed: 0,
            eta: 0,
          });
          setTimeout(() => {
            updateFile(currentFile.id, { status: 'Completed' });
          }, 1500); // Simulate verification time
        } else {
          updateFile(currentFile.id, {
            progress: newProgress,
            speed: randomSpeed,
            eta: newEta,
            chunks: {
              ...currentFile.chunks,
              transferred: Math.min(
                currentFile.chunks.transferred + 1,
                currentFile.chunks.total
              ),
            },
          });
        }
      }
    }, 1000); // Update every second

    return () => clearInterval(interval);
  }, [files, updateFile]);

  const handleStatusChange = (id: string, status: FileStatus) => {
    const file = files.find((f) => f.id === id);
    if (!file) return;

    if(status === 'Paused' && file.status === 'Uploading') {
        updateFile(id, { status: 'Paused', speed: 0, eta: Infinity });
    } else if (status === 'Uploading' && file.status === 'Paused') {
        // Find if another transfer is active
        const activeTransfer = files.find(f => f.status === 'Uploading');
        if (activeTransfer) {
            updateFile(activeTransfer.id, { status: 'Paused', speed: 0, eta: Infinity });
        }
        updateFile(id, { status: 'Uploading' });
    }
  };

  const handlePriorityChange = (id: string, priority: FilePriority) => {
    updateFile(id, { priority });
  };
  
  const handleRemoveFile = (id: string) => {
    setFiles(files => files.filter(f => f.id !== id));
  };


  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row gap-4 justify-between items-start sm:items-center">
        <ConnectionStatus />
        <Button onClick={() => setIsModalOpen(true)}>
          <Wand2 className="mr-2" />
          Optimize Strategy
        </Button>
      </div>

      <FileTransferList
        files={files}
        onStatusChange={handleStatusChange}
        onPriorityChange={handlePriorityChange}
        onRemoveFile={handleRemoveFile}
      />
      
      <OptimizeModal isOpen={isModalOpen} onOpenChange={setIsModalOpen} />
    </div>
  );
}
