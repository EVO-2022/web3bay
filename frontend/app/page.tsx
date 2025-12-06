import Link from 'next/link';
import { ConnectButton } from '@rainbow-me/rainbowkit';
import { ListingCard } from '@/components/ListingCard';

async function getListings() {
  try {
    const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001'}/api/listings?status=active`, {
      cache: 'no-store',
    });
    if (!res.ok) return [];
    return res.json();
  } catch {
    return [];
  }
}

export default async function Home() {
  const listings = await getListings();

  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            <div className="flex items-center">
              <Link href="/" className="text-2xl font-bold text-primary-600">
                Web3bay
              </Link>
            </div>
            <div className="flex items-center gap-4">
              <Link
                href="/listings/create"
                className="px-4 py-2 text-sm font-medium text-gray-700 hover:text-gray-900"
              >
                Create Listing
              </Link>
              <Link
                href="/orders"
                className="px-4 py-2 text-sm font-medium text-gray-700 hover:text-gray-900"
              >
                My Orders
              </Link>
              <Link
                href="/stakes"
                className="px-4 py-2 text-sm font-medium text-gray-700 hover:text-gray-900"
              >
                Stakes
              </Link>
              <Link
                href="/admin/disputes"
                className="px-4 py-2 text-sm font-medium text-gray-700 hover:text-gray-900"
              >
                Admin
              </Link>
              <ConnectButton />
            </div>
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            Marketplace
          </h1>
          <p className="text-gray-600">
            Buy and sell Physical, Digital, and NFT items with USDC escrow
          </p>
        </div>

        <div className="mb-6 flex gap-4">
          <select className="px-4 py-2 border border-gray-300 rounded-lg">
            <option value="">All Types</option>
            <option value="Physical">Physical</option>
            <option value="Digital">Digital</option>
            <option value="NFT">NFT</option>
          </select>
          <input
            type="text"
            placeholder="Search..."
            className="flex-1 px-4 py-2 border border-gray-300 rounded-lg"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {listings.map((listing: any) => (
            <ListingCard key={listing.id} listing={listing} />
          ))}
        </div>

        {listings.length === 0 && (
          <div className="text-center py-12">
            <p className="text-gray-500">No listings found</p>
          </div>
        )}
      </main>
    </div>
  );
}
