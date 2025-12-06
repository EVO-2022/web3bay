import { getListing } from '@/lib/api';
import { PurchaseButton } from '@/components/PurchaseButton';
import Link from 'next/link';

async function getListingData(id: string) {
  try {
    return await getListing(id);
  } catch {
    return null;
  }
}

export default async function ListingPage({ params }: { params: { id: string } }) {
  const listing = await getListingData(params.id);

  if (!listing) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <p className="text-gray-600">Listing not found</p>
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

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div>
            {listing.images && listing.images.length > 0 ? (
              <img
                src={listing.images[0]}
                alt={listing.title}
                className="w-full rounded-lg shadow-lg"
              />
            ) : (
              <div className="w-full h-96 bg-gray-200 rounded-lg flex items-center justify-center">
                <p className="text-gray-400">No image</p>
              </div>
            )}
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <h1 className="text-3xl font-bold text-gray-900 mb-4">{listing.title}</h1>

            <div className="mb-6">
              <div className="flex items-center gap-2 mb-2">
                <span className="text-sm text-gray-500">Seller:</span>
                <span className="font-medium">{listing.seller?.username || listing.seller?.walletAddress}</span>
                {listing.seller?.reputationScore && (
                  <span className="text-sm text-green-600">
                    ⭐ {listing.seller.reputationScore.toFixed(1)}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2">
                <span className="px-2 py-1 bg-primary-100 text-primary-700 rounded text-sm">
                  {listing.itemType}
                </span>
                {listing.category && (
                  <span className="px-2 py-1 bg-gray-100 text-gray-700 rounded text-sm">
                    {listing.category}
                  </span>
                )}
              </div>
            </div>

            <div className="mb-6">
              <p className="text-4xl font-bold text-gray-900 mb-2">
                ${listing.price.toFixed(2)} USDC
              </p>
              {listing.shippingCost && (
                <p className="text-sm text-gray-500">
                  + ${listing.shippingCost.toFixed(2)} shipping
                </p>
              )}
            </div>

            <div className="mb-6">
              <h2 className="text-lg font-semibold mb-2">Description</h2>
              <p className="text-gray-700 whitespace-pre-wrap">{listing.description}</p>
            </div>

            {listing.itemType === 'NFT' && (
              <div className="mb-6 p-4 bg-gray-50 rounded">
                <p className="text-sm text-gray-600">
                  <strong>Contract:</strong> {listing.nftContractAddress}
                </p>
                <p className="text-sm text-gray-600">
                  <strong>Token ID:</strong> {listing.nftTokenId}
                </p>
                <p className="text-sm text-gray-600">
                  <strong>Standard:</strong> {listing.nftStandard}
                </p>
              </div>
            )}

            <PurchaseButton listing={listing} />
          </div>
        </div>
      </main>
    </div>
  );
}
