'use client';

import { useEffect, useState } from 'react';
import { useAccount } from 'wagmi';
import { getOrder } from '@/lib/api';
import Link from 'next/link';
import { EscrowStatus } from '@/components/EscrowStatus';
import { DisputeButton } from '@/components/DisputeButton';

export default function OrderPage({ params }: { params: { id: string } }) {
  const { address } = useAccount();
  const [order, setOrder] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadOrder();
  }, []);

  const loadOrder = async () => {
    try {
      const data = await getOrder(params.id);
      setOrder(data);
    } catch (error) {
      console.error('Error loading order:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <p className="text-gray-600">Loading...</p>
      </div>
    );
  }

  if (!order) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <p className="text-gray-600">Order not found</p>
      </div>
    );
  }

  const isBuyer = address?.toLowerCase() === order.buyer.walletAddress.toLowerCase();
  const isSeller = address?.toLowerCase() === order.seller.walletAddress.toLowerCase();

  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            <Link href="/" className="flex items-center text-2xl font-bold text-primary-600">
              Web3bay
            </Link>
          </div>
        </div>
      </nav>

      <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-8">Order Details</h1>

        <div className="bg-white rounded-lg shadow p-6 mb-6">
          <h2 className="text-xl font-semibold mb-4">{order.listing.title}</h2>

          <div className="grid grid-cols-2 gap-4 mb-6">
            <div>
              <p className="text-sm text-gray-500">Amount</p>
              <p className="text-lg font-semibold">${order.orderAmount.toFixed(2)} USDC</p>
            </div>
            <div>
              <p className="text-sm text-gray-500">Status</p>
              <p className="text-lg font-semibold capitalize">{order.status}</p>
            </div>
            <div>
              <p className="text-sm text-gray-500">Chain</p>
              <p className="text-lg font-semibold">
                {order.chainId === 1 ? 'Ethereum' : 'Base'}
              </p>
            </div>
            <div>
              <p className="text-sm text-gray-500">Escrow Address</p>
              <p className="text-sm font-mono break-all">{order.escrowAddress}</p>
            </div>
          </div>

          <EscrowStatus order={order} />
        </div>

        {order.status === 'delivered' && isBuyer && (
          <div className="bg-white rounded-lg shadow p-6 mb-6">
            <h3 className="text-lg font-semibold mb-4">Actions</h3>
            <div className="flex gap-4">
              <DisputeButton orderId={order.id} />
            </div>
          </div>
        )}

        {order.dispute && (
          <div className="bg-white rounded-lg shadow p-6">
            <h3 className="text-lg font-semibold mb-4">Dispute</h3>
            <p className="text-gray-700 mb-2">
              <strong>Reason:</strong> {order.dispute.reason}
            </p>
            <p className="text-gray-700 mb-2">
              <strong>Description:</strong> {order.dispute.description}
            </p>
            <p className="text-gray-700">
              <strong>Status:</strong> {order.dispute.status}
            </p>
          </div>
        )}
      </main>
    </div>
  );
}

