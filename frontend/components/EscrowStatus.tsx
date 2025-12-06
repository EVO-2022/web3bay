'use client';

import { useEffect, useState } from 'react';
import { formatDistanceToNow } from 'date-fns';

interface EscrowStatusProps {
  order: {
    id: string;
    status: string;
    deliveredAt?: string;
    releaseWindow: number;
    canAutoRelease: boolean;
  };
}

export function EscrowStatus({ order }: EscrowStatusProps) {
  const [timeRemaining, setTimeRemaining] = useState<string>('');

  useEffect(() => {
    if (order.status === 'delivered' && order.deliveredAt) {
      const updateTime = () => {
        const delivered = new Date(order.deliveredAt!);
        const releaseTime = new Date(delivered.getTime() + order.releaseWindow * 1000);
        const now = new Date();

        if (now >= releaseTime) {
          setTimeRemaining('Release window expired - can auto-release');
        } else {
          const diff = releaseTime.getTime() - now.getTime();
          const hours = Math.floor(diff / (1000 * 60 * 60));
          const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
          setTimeRemaining(`${hours}h ${minutes}m remaining`);
        }
      };

      updateTime();
      const interval = setInterval(updateTime, 60000); // Update every minute

      return () => clearInterval(interval);
    }
  }, [order]);

  return (
    <div className="border-t pt-4">
      <h3 className="font-semibold mb-2">Escrow Status</h3>
      <div className="space-y-2">
        <div className="flex justify-between">
          <span className="text-gray-600">Status:</span>
          <span className="font-medium capitalize">{order.status}</span>
        </div>
        {order.status === 'delivered' && timeRemaining && (
          <div className="flex justify-between">
            <span className="text-gray-600">Auto-release:</span>
            <span className="font-medium">{timeRemaining}</span>
          </div>
        )}
        {order.canAutoRelease && (
          <button className="w-full mt-4 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700">
            Auto-Release Funds
          </button>
        )}
      </div>
    </div>
  );
}

