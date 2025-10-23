'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import { Wifi } from 'lucide-react';

type Status = 'good' | 'average' | 'poor';

interface NetworkMetric {
  value: string;
  status: Status;
}

const getStatus = (value: number, thresholds: [number, number]): Status => {
  if (value < thresholds[0]) return 'good';
  if (value < thresholds[1]) return 'average';
  return 'poor';
};

export function ConnectionStatus() {
  const [latency, setLatency] = useState<NetworkMetric>({ value: '0 ms', status: 'good' });
  const [bandwidth, setBandwidth] = useState<NetworkMetric>({ value: '0 Mbps', status: 'good' });
  const [stability, setStability] = useState<NetworkMetric>({ value: '0%', status: 'good' });

  useEffect(() => {
    const interval = setInterval(() => {
      const rawLatency = Math.random() * 200 + 20; // 20-220ms
      const rawBandwidth = Math.random() * 50 + 5; // 5-55Mbps
      const rawStability = Math.random() * 10 + 90; // 90-100%

      setLatency({
        value: `${Math.round(rawLatency)} ms`,
        status: getStatus(rawLatency, [80, 150]),
      });
      setBandwidth({
        value: `${rawBandwidth.toFixed(1)} Mbps`,
        status: getStatus(rawBandwidth, [15, 8]) === 'good' ? 'good' : getStatus(rawBandwidth, [15, 8]) === 'average' ? 'average' : 'poor',
      });
       setStability({
        value: `${rawStability.toFixed(1)}%`,
        status: getStatus(100 - rawStability, [2, 5]),
      });
    }, 2000);

    return () => clearInterval(interval);
  }, []);

  const statusColors: Record<Status, string> = {
    good: 'bg-green-500',
    average: 'bg-yellow-500',
    poor: 'bg-red-500',
  };

  return (
    <Card className="w-full sm:w-auto">
      <CardHeader className="pb-2">
        <CardTitle className="text-base font-medium flex items-center gap-2">
          <Wifi size={18} />
          Connection Health
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="flex items-center gap-6 text-sm">
          <div className="flex items-center gap-2">
            <span
              className={cn(
                'h-2.5 w-2.5 rounded-full',
                statusColors[latency.status]
              )}
            />
            <div>
              <div className="text-muted-foreground">Latency</div>
              <div className="font-semibold">{latency.value}</div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span
              className={cn(
                'h-2.5 w-2.5 rounded-full',
                statusColors[bandwidth.status]
              )}
            />
            <div>
              <div className="text-muted-foreground">Bandwidth</div>
              <div className="font-semibold">{bandwidth.value}</div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span
              className={cn(
                'h-2.5 w-2.5 rounded-full',
                statusColors[stability.status]
              )}
            />
            <div>
              <div className="text-muted-foreground">Stability</div>
              <div className="font-semibold">{stability.value}</div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
