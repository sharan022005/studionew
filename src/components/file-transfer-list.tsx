'use client';

import type { FileTransfer, FilePriority, FileStatus } from '@/lib/types';
import {
  Archive,
  File as FileIcon,
  FileText,
  FileVideo,
  Pause,
  Play,
  Trash2,
  CheckCircle2,
  XCircle,
  Clock,
  Loader,
  Cloud,
  Inbox,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { Skeleton } from './ui/skeleton';

interface FileTransferListProps {
  files: FileTransfer[];
  loading: boolean;
  onStatusChange: (id: string, status: FileStatus) => void;
  onPriorityChange: (id: string, priority: FilePriority) => void;
  onRemoveFile: (id: string) => void;
}

const fileTypeIcons = {
  video: <FileVideo className="h-5 w-5 text-muted-foreground" />,
  image: <FileIcon className="h-5 w-5 text-muted-foreground" />,
  archive: <Archive className="h-5 w-5 text-muted-foreground" />,
  document: <FileText className="h-5 w-5 text-muted-foreground" />,
  other: <FileIcon className="h-5 w-5 text-muted-foreground" />,
};

const formatBytes = (bytes: number, decimals = 2) => {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
};

const formatEta = (seconds: number) => {
  if (seconds === Infinity || seconds < 0 || isNaN(seconds)) return 'N/A';
  if (seconds < 60) return `${Math.round(seconds)}s`;
  if (seconds < 3600) return `${Math.round(seconds / 60)}m`;
  return `${Math.round(seconds / 3600)}h`;
};

const statusConfig: Record<
  FileStatus,
  { icon: React.ReactNode; color: string; variant: 'default' | 'secondary' | 'outline' | 'destructive' }
> = {
  Uploading: { icon: <Loader className="h-3 w-3 animate-spin" />, color: 'text-blue-400', variant: 'secondary' },
  Verifying: { icon: <Loader className="h-3 w-3 animate-spin" />, color: 'text-purple-400', variant: 'secondary' },
  Paused: { icon: <Clock className="h-3 w-3" />, color: 'text-yellow-400', variant: 'secondary' },
  Queued: { icon: <Clock className="h-3 w-3" />, color: 'text-gray-400', variant: 'outline' },
  Completed: { icon: <Cloud className="h-3 w-3" />, color: 'text-green-400', variant: 'secondary' },
  Failed: { icon: <XCircle className="h-3 w-3" />, color: 'text-red-400', variant: 'destructive' },
};

const TableSkeleton = () => (
  <Table>
    <TableHeader>
      <TableRow>
        <TableHead className="w-[40%]">File</TableHead>
        <TableHead>Status</TableHead>
        <TableHead className="w-[20%]">Progress</TableHead>
        <TableHead>Speed & ETA</TableHead>
        <TableHead>Priority</TableHead>
        <TableHead className="text-right">Actions</TableHead>
      </TableRow>
    </TableHeader>
    <TableBody>
      {[...Array(3)].map((_, i) => (
        <TableRow key={i}>
          <TableCell>
            <div className="flex items-center gap-3">
              <Skeleton className="h-5 w-5" />
              <div>
                <Skeleton className="h-4 w-48" />
                <Skeleton className="h-3 w-20 mt-1" />
              </div>
            </div>
          </TableCell>
          <TableCell><Skeleton className="h-6 w-24" /></TableCell>
          <TableCell><Skeleton className="h-4 w-32" /></TableCell>
          <TableCell><Skeleton className="h-4 w-24" /></TableCell>
          <TableCell><Skeleton className="h-8 w-24" /></TableCell>
          <TableCell className="text-right"><Skeleton className="h-8 w-16" /></TableCell>
        </TableRow>
      ))}
    </TableBody>
  </Table>
)

const EmptyState = () => (
  <div className="flex flex-col items-center justify-center text-center p-12 border-2 border-dashed rounded-lg">
    <Inbox className="h-12 w-12 text-muted-foreground" />
    <h3 className="mt-4 text-lg font-semibold text-foreground">No Files in Queue</h3>
    <p className="mt-2 text-sm text-muted-foreground">
      Click "Add File" to start a new transfer.
    </p>
  </div>
)

export function FileTransferList({
  files,
  loading,
  onStatusChange,
  onPriorityChange,
  onRemoveFile,
}: FileTransferListProps) {
  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>File Transfers</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="w-full overflow-x-auto">
            <TableSkeleton />
          </div>
        </CardContent>
      </Card>
    )
  }

  if (files.length === 0) {
     return (
      <Card>
        <CardHeader>
          <CardTitle>File Transfers</CardTitle>
        </CardHeader>
        <CardContent>
          <EmptyState />
        </CardContent>
      </Card>
    )
  }

  return (
    <TooltipProvider>
      <Card>
        <CardHeader>
          <CardTitle>File Transfers</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="w-full overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-[40%]">File</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="w-[20%]">Progress</TableHead>
                  <TableHead>Speed & ETA</TableHead>
                  <TableHead>Priority</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {files.map((file) => {
                  const config = statusConfig[file.status];
                  return (
                    <TableRow key={file.id}>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          {fileTypeIcons[file.fileType]}
                          <div>
                            <div className="font-medium">{file.name}</div>
                            <div className="text-sm text-muted-foreground">
                              {formatBytes(file.size)}
                            </div>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant={config.variant} className={cn("gap-1.5", config.color)}>
                          {config.icon}
                          {file.status}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Progress value={file.progress} className="h-2 w-[100px]" />
                          <span className="text-sm text-muted-foreground w-10 text-right">
                            {Math.round(file.progress)}%
                          </span>
                        </div>
                        <div className="text-xs text-muted-foreground mt-1">
                          Chunk {file.chunks.transferred}/{file.chunks.total}
                          {file.status === 'Verifying' && <CheckCircle2 className="inline-block ml-1 h-3 w-3 text-green-500" />}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="text-sm font-medium">{file.status === 'Uploading' ? `${file.speed.toFixed(2)} MB/s` : '--'}</div>
                        <div className="text-xs text-muted-foreground">{formatEta(file.eta)} left</div>
                      </TableCell>
                      <TableCell>
                        <Select
                          value={file.priority}
                          onValueChange={(value: FilePriority) =>
                            onPriorityChange(file.id, value)
                          }
                          disabled={file.status === 'Completed' || file.status === 'Verifying'}
                        >
                          <SelectTrigger className="w-[100px] h-8 text-xs">
                            <SelectValue placeholder="Priority" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="high">High</SelectItem>
                            <SelectItem value="medium">Medium</SelectItem>
                            <SelectItem value="low">Low</SelectItem>
                          </SelectContent>
                        </Select>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex gap-1 justify-end">
                          {file.status === 'Uploading' && (
                             <Tooltip>
                              <TooltipTrigger asChild>
                                <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => onStatusChange(file.id, 'Paused')}>
                                  <Pause className="h-4 w-4" />
                                </Button>
                              </TooltipTrigger>
                              <TooltipContent>Pause</TooltipContent>
                            </Tooltip>
                          )}
                          {file.status === 'Paused' && (
                             <Tooltip>
                              <TooltipTrigger asChild>
                                <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => onStatusChange(file.id, 'Uploading')}>
                                  <Play className="h-4 w-4" />
                                </Button>
                              </TooltipTrigger>
                              <TooltipContent>Resume</TooltipContent>
                            </Tooltip>
                          )}
                           {file.status !== 'Uploading' && file.status !== 'Paused' && <div className="w-8 h-8"/>}
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-destructive" onClick={() => onRemoveFile(file.id)}>
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </TooltipTrigger>
                            <TooltipContent>Remove</TooltipContent>
                          </Tooltip>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </TooltipProvider>
  );
}
