'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { getOptimalStrategy } from '@/app/actions';
import type { OptimizeTransferStrategyOutput } from '@/ai/flows/optimize-transfer-strategy';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Bot, Check, Clock, Gauge, Lightbulb } from 'lucide-react';
import { Skeleton } from './ui/skeleton';

interface OptimizeModalProps {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
}

const formSchema = z.object({
  networkConditions: z
    .string()
    .min(10, 'Please describe network conditions in more detail (e.g., "unstable 4G, high packet loss").'),
  fileSizeMB: z.coerce
    .number({ invalid_type_error: 'Please enter a number.' })
    .positive('File size must be positive.'),
  filePriority: z.enum(['high', 'medium', 'low']),
});

export function OptimizeModal({ isOpen, onOpenChange }: OptimizeModalProps) {
  const { toast } = useToast();
  const [result, setResult] = useState<OptimizeTransferStrategyOutput | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      networkConditions: '',
      fileSizeMB: 100,
      filePriority: 'medium',
    },
  });

  async function onSubmit(values: z.infer<typeof formSchema>) {
    setIsLoading(true);
    setResult(null);
    const { data, error } = await getOptimalStrategy(values);

    if (error) {
      toast({
        variant: 'destructive',
        title: 'Optimization Failed',
        description: error,
      });
    } else if (data) {
      setResult(data);
    }
    setIsLoading(false);
  }

  const handleClose = (open: boolean) => {
    if (!open) {
      form.reset();
      setResult(null);
      setIsLoading(false);
    }
    onOpenChange(open);
  }

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-[600px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 font-headline text-xl">
            <Bot className="text-accent"/>
            AI Transfer Strategy Optimizer
            </DialogTitle>
          <DialogDescription>
            Let our AI analyze your situation to suggest the best transfer settings for speed and reliability.
          </DialogDescription>
        </DialogHeader>

        {!result && !isLoading && (
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 pt-4">
            <FormField
              control={form.control}
              name="networkConditions"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Current Network Conditions</FormLabel>
                  <FormControl>
                    <Textarea placeholder="e.g., Unstable satellite link, frequent dropouts" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <div className="grid grid-cols-2 gap-4">
               <FormField
                control={form.control}
                name="fileSizeMB"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>File Size (MB)</FormLabel>
                    <FormControl>
                      <Input type="number" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
               <FormField
                control={form.control}
                name="filePriority"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>File Priority</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select priority" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="high">High</SelectItem>
                        <SelectItem value="medium">Medium</SelectItem>
                        <SelectItem value="low">Low</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
            <DialogFooter>
              <Button type="submit" disabled={isLoading} className="bg-accent text-accent-foreground hover:bg-accent/90">
                Optimize
              </Button>
            </DialogFooter>
          </form>
        </Form>
        )}
        
        {isLoading && (
          <div className="space-y-4 pt-4">
            <Skeleton className="h-10 w-full" />
            <div className="grid grid-cols-3 gap-4">
              <Skeleton className="h-24 w-full" />
              <Skeleton className="h-24 w-full" />
              <Skeleton className="h-24 w-full" />
            </div>
          </div>
        )}

        {result && (
          <div className="pt-4 space-y-4">
            <Card className="bg-secondary">
              <CardHeader className="pb-2">
                <CardTitle className="text-base flex items-center gap-2 text-accent">
                    <Lightbulb size={18}/>
                    Suggested Strategy
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm">{result.suggestedStrategy}</p>
              </CardContent>
            </Card>

            <div className="grid grid-cols-2 gap-4">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Estimated Time</CardTitle>
                  <Clock size={16} className="text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold font-headline">{result.estimatedTransferTimeSeconds.toFixed(0)}s</div>
                </CardContent>
              </Card>
              <Card>
                 <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Confidence</CardTitle>
                  <Gauge size={16} className="text-muted-foreground" />
                </CardHeader>
                <CardContent>
                   <div className="text-2xl font-bold font-headline">{(result.confidenceLevel * 100).toFixed(0)}%</div>
                </CardContent>
              </Card>
            </div>
             <DialogFooter>
                <Button onClick={() => setResult(null)}>
                    <Check className="mr-2" />
                    Done
                </Button>
            </DialogFooter>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
