'use client';

import { useAccount } from 'wagmi';
import { useEffect, useState } from 'react';
import Link from 'next/link';

export default function StakesPage() {
  const { address } = useAccount();
  const [stakeInfo, setStakeInfo] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (address) {
      loadStakeInfo();
    }
  }, [address]);

  const loadStakeInfo = async () => {
    // This would fetch from the smart contract
    // For now, showing UI structure
    setStakeInfo({
      amount: 0,
      isLocked: false,
      requiredStake: 25,
    });
    setLoading(false);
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
              Web3bay
            </Link>
          </div>
        </div>
      </nav>

      <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-8">Seller Stake</h1>

        <div className="bg-white rounded-lg shadow p-6 mb-6">
          <h2 className="text-xl font-semibold mb-4">Stake Information</h2>

          <div className="space-y-4">
            <div>
              <p className="text-sm text-gray-500">Current Stake</p>
              <p className="text-2xl font-bold">
                ${stakeInfo?.amount || 0} USDC
              </p>
            </div>

            <div>
              <p className="text-sm text-gray-500">Status</p>
              <p className="text-lg">
                {stakeInfo?.isLocked ? (
                  <span className="text-yellow-600">Locked</span>
                ) : (
                  <span className="text-green-600">Available</span>
                )}
              </p>
            </div>

            <div className="border-t pt-4">
              <h3 className="font-semibold mb-2">Stake Tiers</h3>
              <ul className="space-y-2 text-sm">
                <li>&lt; $100 → $25 stake</li>
                <li>$100 - $1,000 → $50 stake</li>
                <li>$1,000+ → $100 stake</li>
              </ul>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-xl font-semibold mb-4">Deposit Stake</h2>
          <p className="text-gray-600 mb-4">
            Deposit USDC to your stake vault to start selling. Your stake will be locked during active orders and refunded after successful trades.
          </p>
          <button className="px-6 py-3 bg-primary-600 text-white rounded-lg hover:bg-primary-700">
            Deposit Stake
          </button>
        </div>
      </main>
    </div>
  );
}

