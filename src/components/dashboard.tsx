'use client';

import type { FileTransfer, FilePriority, FileStatus } from '@/lib/types';
import { useState, useEffect, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Plus, Wand2 } from 'lucide-react';
import { FileTransferList } from './file-transfer-list';
import { ConnectionStatus } from './connection-status';
import { OptimizeModal } from './optimize-modal';
import { AddFileModal } from './add-file-modal';
import { useCollection, useFirestore } from '@/firebase';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  serverTimestamp,
  updateDoc,
} from 'firebase/firestore';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';

const priorityOrder: Record<FilePriority, number> = { high: 1, medium: 2, low: 3 };

const getFileType = (fileName: string): FileTransfer['fileType'] => {
  const extension = fileName.split('.').pop()?.toLowerCase();
  if (!extension) return 'other';
  if (['zip', 'rar', '7z', 'tar', 'gz'].includes(extension)) return 'archive';
  if (['jpg', 'jpeg', 'png', 'gif', 'bmp', 'tiff', 'svg'].includes(extension)) return 'image';
  if (['mp4', 'mov', 'avi', 'mkv', 'webm'].includes(extension)) return 'video';
  if (['pdf', 'doc', 'docx', 'txt', 'sh', 'csv', 'xls', 'xlsx'].includes(extension)) return 'document';
  return 'other';
};

export function Dashboard() {
  const [isOptimizeModalOpen, setIsOptimizeModalOpen] = useState(false);
  const [isAddFileModalOpen, setIsAddFileModalOpen] = useState(false);
  const firestore = useFirestore();
  const filesCollection = firestore ? collection(firestore, 'files') : null;
  const { data: files = [], loading } = useCollection<FileTransfer>(filesCollection);

  const updateFile = useCallback(
    (id: string, newProps: Partial<Omit<FileTransfer, 'id'>>) => {
      if (!firestore) return;
      const fileRef = doc(firestore, 'files', id);
      updateDoc(fileRef, newProps).catch(async (serverError) => {
        const permissionError = new FirestorePermissionError({
          path: fileRef.path,
          operation: 'update',
          requestResourceData: newProps,
        });
        errorEmitter.emit('permission-error', permissionError);
      });
    },
    [firestore]
  );

  useEffect(() => {
    const interval = setInterval(() => {
      if (!firestore || loading || !files || files.length === 0) return;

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
            if (firestore) { // Re-check firestore availability
                const verifyFileRef = doc(firestore, 'files', currentFile.id);
                updateDoc(verifyFileRef, { status: 'Completed' }).catch(async (serverError) => {
                    const permissionError = new FirestorePermissionError({
                        path: verifyFileRef.path,
                        operation: 'update',
                        requestResourceData: { status: 'Completed' },
                    });
                    errorEmitter.emit('permission-error', permissionError);
                });
            }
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
  }, [files, updateFile, firestore, loading]);


  const handleStatusChange = (id: string, status: FileStatus) => {
    const file = files.find((f) => f.id === id);
    if (!file) return;

    if(status === 'Paused' && file.status === 'Uploading') {
        updateFile(id, { status: 'Paused', speed: 0, eta: Infinity });
    } else if (status === 'Uploading' && file.status === 'Paused') {
        const activeTransfer = files.find(f => f.status === 'Uploading');
        if (activeTransfer) {
            updateFile(activeTransfer.id, { status: 'Queued' });
        }
        updateFile(id, { status: 'Uploading' });
    }
  };

  const handlePriorityChange = (id: string, priority: FilePriority) => {
    updateFile(id, { priority });
  };
  
  const handleRemoveFile = async (id: string) => {
    if (!firestore) return;
    const fileRef = doc(firestore, 'files', id);
    deleteDoc(fileRef).catch(async (serverError) => {
        const permissionError = new FirestorePermissionError({
            path: fileRef.path,
            operation: 'delete',
        });
        errorEmitter.emit('permission-error', permissionError);
    });
  };

  const handleAddFile = async (newFile: { name: string; size: number, priority: FilePriority }) => {
    if (!firestore || !filesCollection) return;
    const fileData: Omit<FileTransfer, 'id'> = {
      name: newFile.name,
      size: newFile.size * 1024 * 1024, // MB to bytes
      priority: newFile.priority,
      status: 'Queued',
      progress: 0,
      speed: 0,
      eta: Infinity,
      chunks: { total: Math.ceil(newFile.size), transferred: 0 },
      fileType: getFileType(newFile.name),
      createdAt: serverTimestamp() as any,
    };
    addDoc(filesCollection, fileData).catch(async (serverError) => {
        const permissionError = new FirestorePermissionError({
            path: filesCollection.path,
            operation: 'create',
            requestResourceData: fileData
        });
        errorEmitter.emit('permission-error', permissionError);
    });
    setIsAddFileModalOpen(false);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row gap-4 justify-between items-start sm:items-center">
        <ConnectionStatus />
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => setIsAddFileModalOpen(true)}>
            <Plus className="mr-2" />
            Add File
          </Button>
          <Button onClick={() => setIsOptimizeModalOpen(true)}>
            <Wand2 className="mr-2" />
            Optimize Strategy
          </Button>
        </div>
      </div>

      <FileTransferList
        files={files}
        loading={loading}
        onStatusChange={handleStatusChange}
        onPriorityChange={handlePriorityChange}
        onRemoveFile={handleRemoveFile}
      />
      
      <OptimizeModal isOpen={isOptimizeModalOpen} onOpenChange={setIsOptimizeModalOpen} />
      <AddFileModal isOpen={isAddFileModalOpen} onOpenChange={setIsAddFileModalOpen} onAddFile={handleAddFile} />
    </div>
  );
}
