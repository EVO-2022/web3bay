import Link from 'next/link';

interface ListingCardProps {
  listing: {
    id: string;
    title: string;
    description: string;
    price: number;
    itemType: string;
    images?: string[];
    seller?: {
      username?: string;
      reputationScore?: number;
    };
  };
}

export function ListingCard({ listing }: ListingCardProps) {
  return (
    <Link href={`/listings/${listing.id}`}>
      <div className="bg-white rounded-lg shadow hover:shadow-lg transition-shadow overflow-hidden">
        {listing.images && listing.images.length > 0 ? (
          <img
            src={listing.images[0]}
            alt={listing.title}
            className="w-full h-48 object-cover"
          />
        ) : (
          <div className="w-full h-48 bg-gray-200 flex items-center justify-center">
            <p className="text-gray-400">No image</p>
          </div>
        )}
        <div className="p-4">
          <h3 className="font-semibold text-lg mb-2 line-clamp-2">{listing.title}</h3>
          <p className="text-gray-600 text-sm mb-3 line-clamp-2">{listing.description}</p>
          <div className="flex justify-between items-center">
            <span className="text-xl font-bold text-primary-600">
              ${listing.price.toFixed(2)}
            </span>
            <span className="px-2 py-1 bg-primary-100 text-primary-700 rounded text-xs">
              {listing.itemType}
            </span>
          </div>
          {listing.seller && (
            <div className="mt-2 text-xs text-gray-500">
              {listing.seller.username || 'Seller'}
              {listing.seller.reputationScore && (
                <span className="ml-2">⭐ {listing.seller.reputationScore.toFixed(1)}</span>
              )}
            </div>
          )}
        </div>
      </div>
    </Link>
  );
}

