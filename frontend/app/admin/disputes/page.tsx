'use client';

import { useEffect, useState } from 'react';
import { useAccount } from 'wagmi';
import Link from 'next/link';
import { getDisputes, voteOnDispute } from '@/lib/api';

export default function AdminDisputesPage() {
  const { address } = useAccount();
  const [disputes, setDisputes] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadDisputes();
  }, []);

  const loadDisputes = async () => {
    try {
      const data = await getDisputes();
      setDisputes(data.filter((d: any) => d.status === 'open'));
    } catch (error) {
      console.error('Error loading disputes:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleVote = async (disputeId: string, vote: 'buyer' | 'seller') => {
    if (!address) {
      alert('Please connect your wallet');
      return;
    }

    try {
      await voteOnDispute(disputeId, address, vote);
      alert('Vote submitted');
      loadDisputes();
    } catch (error: any) {
      alert(error.message || 'Failed to vote');
    }
  };

  if (!address) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <p className="text-gray-600">Please connect your wallet</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            <Link href="/" className="flex items-center text-2xl font-bold text-primary-600">
              Web3bay Admin
            </Link>
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-8">Dispute Resolution</h1>

        {loading ? (
          <p className="text-gray-600">Loading...</p>
        ) : disputes.length === 0 ? (
          <p className="text-gray-600">No open disputes</p>
        ) : (
          <div className="space-y-6">
            {disputes.map((dispute) => (
              <div key={dispute.id} className="bg-white rounded-lg shadow p-6">
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <h3 className="text-lg font-semibold">Order #{dispute.order.id}</h3>
                    <p className="text-sm text-gray-500">
                      {dispute.order.listing.title}
                    </p>
                  </div>
                  <span className="px-3 py-1 bg-red-100 text-red-700 rounded text-sm">
                    {dispute.status}
                  </span>
                </div>

                <div className="mb-4">
                  <p className="text-sm text-gray-500 mb-1">Reason</p>
                  <p className="font-medium">{dispute.reason}</p>
                </div>

                <div className="mb-4">
                  <p className="text-sm text-gray-500 mb-1">Description</p>
                  <p className="text-gray-700">{dispute.description}</p>
                </div>

                <div className="grid grid-cols-2 gap-4 mb-4">
                  <div>
                    <p className="text-sm text-gray-500">Buyer</p>
                    <p className="font-medium">{dispute.order.buyer.walletAddress}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">Seller</p>
                    <p className="font-medium">{dispute.order.seller.walletAddress}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">Amount</p>
                    <p className="font-medium">${dispute.order.orderAmount.toFixed(2)} USDC</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">Opened</p>
                    <p className="font-medium">
                      {new Date(dispute.openedAt).toLocaleString()}
                    </p>
                  </div>
                </div>

                <div className="border-t pt-4">
                  <h4 className="font-semibold mb-2">Admin Votes</h4>
                  <div className="mb-4">
                    {Object.entries(dispute.adminVotes || {}).map(([admin, vote]: [string, any]) => (
                      <div key={admin} className="text-sm text-gray-600">
                        {admin.slice(0, 6)}...{admin.slice(-4)}: {vote.vote}
                      </div>
                    ))}
                  </div>

                  <div className="flex gap-4">
                    <button
                      onClick={() => handleVote(dispute.id, 'buyer')}
                      className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700"
                    >
                      Buyer Wins
                    </button>
                    <button
                      onClick={() => handleVote(dispute.id, 'seller')}
                      className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
                    >
                      Seller Wins
                    </button>
                    <Link
                      href={`/orders/${dispute.orderId}`}
                      className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
                    >
                      View Order
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}

