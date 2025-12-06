'use client';

import { useState } from 'react';
import { useAccount } from 'wagmi';
import { useRouter } from 'next/navigation';
import { createListing } from '@/lib/api';
import Link from 'next/link';

export default function CreateListingPage() {
  const { address } = useAccount();
  const router = useRouter();
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    price: '',
    itemType: 'Physical',
    category: '',
    images: '',
    digitalFileUrl: '',
    nftContractAddress: '',
    nftTokenId: '',
    nftStandard: 'ERC721',
    shippingAddress: '',
    shippingCost: '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!address) {
      setError('Please connect your wallet');
      return;
    }

    setLoading(true);
    setError('');

    try {
      // Get or create user
      const userResponse = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/users`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ walletAddress: address }),
      });
      const user = await userResponse.json();

      const listingData: any = {
        sellerId: user.id,
        title: formData.title,
        description: formData.description,
        price: parseFloat(formData.price),
        itemType: formData.itemType,
        category: formData.category || undefined,
        images: formData.images ? formData.images.split(',').map((url) => url.trim()) : undefined,
      };

      if (formData.itemType === 'Digital') {
        listingData.digitalFileUrl = formData.digitalFileUrl;
      } else if (formData.itemType === 'NFT') {
        listingData.nftContractAddress = formData.nftContractAddress;
        listingData.nftTokenId = formData.nftTokenId;
        listingData.nftStandard = formData.nftStandard;
      } else if (formData.itemType === 'Physical') {
        listingData.shippingAddress = formData.shippingAddress;
        if (formData.shippingCost) {
          listingData.shippingCost = parseFloat(formData.shippingCost);
        }
      }

      const listing = await createListing(listingData);
      router.push(`/listings/${listing.id}`);
    } catch (err: any) {
      setError(err.message || 'Failed to create listing');
    } finally {
      setLoading(false);
    }
  };

  if (!address) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <p className="text-lg text-gray-600 mb-4">Please connect your wallet to create a listing</p>
        </div>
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

      <main className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-8">Create Listing</h1>

        <form onSubmit={handleSubmit} className="bg-white rounded-lg shadow p-6 space-y-6">
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
              {error}
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Title *
            </label>
            <input
              type="text"
              required
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Description *
            </label>
            <textarea
              required
              rows={6}
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Price (USDC) *
              </label>
              <input
                type="number"
                step="0.01"
                required
                value={formData.price}
                onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Item Type *
              </label>
              <select
                value={formData.itemType}
                onChange={(e) => setFormData({ ...formData, itemType: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
              >
                <option value="Physical">Physical</option>
                <option value="Digital">Digital</option>
                <option value="NFT">NFT</option>
              </select>
            </div>
          </div>

          {formData.itemType === 'Digital' && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Digital File URL *
              </label>
              <input
                type="url"
                required
                value={formData.digitalFileUrl}
                onChange={(e) => setFormData({ ...formData, digitalFileUrl: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
              />
            </div>
          )}

          {formData.itemType === 'NFT' && (
            <>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  NFT Contract Address *
                </label>
                <input
                  type="text"
                  required
                  value={formData.nftContractAddress}
                  onChange={(e) => setFormData({ ...formData, nftContractAddress: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Token ID *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.nftTokenId}
                    onChange={(e) => setFormData({ ...formData, nftTokenId: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Standard *
                  </label>
                  <select
                    value={formData.nftStandard}
                    onChange={(e) => setFormData({ ...formData, nftStandard: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
                  >
                    <option value="ERC721">ERC721</option>
                    <option value="ERC1155">ERC1155</option>
                  </select>
                </div>
              </div>
            </>
          )}

          {formData.itemType === 'Physical' && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Shipping Address *
              </label>
              <textarea
                required
                rows={3}
                value={formData.shippingAddress}
                onChange={(e) => setFormData({ ...formData, shippingAddress: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
              />
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Images (comma-separated URLs)
            </label>
            <input
              type="text"
              value={formData.images}
              onChange={(e) => setFormData({ ...formData, images: e.target.value })}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Category
            </label>
            <input
              type="text"
              value={formData.category}
              onChange={(e) => setFormData({ ...formData, category: e.target.value })}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
            />
          </div>

          <div className="flex gap-4">
            <button
              type="submit"
              disabled={loading}
              className="flex-1 bg-primary-600 text-white px-6 py-3 rounded-lg font-medium hover:bg-primary-700 disabled:opacity-50"
            >
              {loading ? 'Creating...' : 'Create Listing'}
            </button>
            <Link
              href="/"
              className="px-6 py-3 border border-gray-300 rounded-lg font-medium hover:bg-gray-50"
            >
              Cancel
            </Link>
          </div>
        </form>
      </main>
    </div>
  );
}

