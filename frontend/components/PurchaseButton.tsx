'use client';

import { useState } from 'react';
import { useAccount, useWriteContract, useWaitForTransactionReceipt } from 'wagmi';
import { parseUnits } from 'viem';
import { createOrder } from '@/lib/api';

interface PurchaseButtonProps {
  listing: {
    id: string;
    price: number;
    itemType: string;
    sellerId: string;
  };
}

const USDC_ADDRESS = process.env.NEXT_PUBLIC_USDC_ADDRESS || '0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913';
const ESCROW_FACTORY_ADDRESS = process.env.NEXT_PUBLIC_ESCROW_FACTORY_ADDRESS || '';

export function PurchaseButton({ listing }: PurchaseButtonProps) {
  const { address } = useAccount();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handlePurchase = async () => {
    if (!address) {
      setError('Please connect your wallet');
      return;
    }

    setLoading(true);
    setError('');

    try {
      // Calculate release window based on item type
      let releaseWindow = 0;
      if (listing.itemType === 'Physical') {
        releaseWindow = 48 * 60 * 60; // 48 hours
      } else if (listing.itemType === 'Digital' || listing.itemType === 'NFT') {
        releaseWindow = 24 * 60 * 60; // 24 hours
      }

      // Create order in backend
      const order = await createOrder({
        listingId: listing.id,
        buyerId: address,
        escrowAddress: '', // Will be set after contract creation
        orderAmount: listing.price,
        chainId: 8453, // Base
        releaseWindow,
      });

      // TODO: Call escrow factory to create escrow
      // Then fund the escrow

      alert('Order created! Please fund the escrow.');
    } catch (err: any) {
      setError(err.message || 'Failed to create order');
    } finally {
      setLoading(false);
    }
  };

  if (!address) {
    return (
      <div className="p-4 bg-yellow-50 border border-yellow-200 rounded">
        <p className="text-yellow-800">Please connect your wallet to purchase</p>
      </div>
    );
  }

  return (
    <div>
      {error && (
        <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 rounded">
          {error}
        </div>
      )}
      <button
        onClick={handlePurchase}
        disabled={loading}
        className="w-full bg-primary-600 text-white px-6 py-3 rounded-lg font-medium hover:bg-primary-700 disabled:opacity-50"
      >
        {loading ? 'Processing...' : `Purchase for $${listing.price.toFixed(2)} USDC`}
      </button>
    </div>
  );
}

