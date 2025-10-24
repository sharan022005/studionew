import { FieldValue } from "firebase/firestore";

export type FileStatus =
  | 'Uploading'
  | 'Paused'
  | 'Completed'
  | 'Queued'
  | 'Failed'
  | 'Verifying';

export type FilePriority = 'high' | 'medium' | 'low';

export interface FileTransfer {
  id: string;
  name: string;
  size: number; // in bytes
  progress: number; // 0-100
  speed: number; // in MB/s
  eta: number; // in seconds
  status: FileStatus;
  priority: FilePriority;
  chunks: { total: number; transferred: number };
  fileType: 'video' | 'image' | 'archive' | 'document' | 'other';
  createdAt: FieldValue;
}
