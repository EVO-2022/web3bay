const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

export async function getListings(params?: { status?: string; itemType?: string }) {
  const query = new URLSearchParams(params as any);
  const response = await fetch(`${API_URL}/api/listings?${query}`);
  if (!response.ok) throw new Error('Failed to fetch listings');
  return response.json();
}

export async function getListing(id: string) {
  const response = await fetch(`${API_URL}/api/listings/${id}`);
  if (!response.ok) throw new Error('Failed to fetch listing');
  return response.json();
}

export async function createListing(data: any) {
  const response = await fetch(`${API_URL}/api/listings`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || 'Failed to create listing');
  }
  return response.json();
}

export async function getOrders(walletAddress?: string) {
  const params = walletAddress ? { buyerId: walletAddress } : {};
  const query = new URLSearchParams(params as any);
  const response = await fetch(`${API_URL}/api/orders?${query}`);
  if (!response.ok) throw new Error('Failed to fetch orders');
  return response.json();
}

export async function getOrder(id: string) {
  const response = await fetch(`${API_URL}/api/orders/${id}`);
  if (!response.ok) throw new Error('Failed to fetch order');
  return response.json();
}

export async function createOrder(data: any) {
  const response = await fetch(`${API_URL}/api/orders`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || 'Failed to create order');
  }
  return response.json();
}

export async function createDispute(data: { orderId: string; reason: string; description: string }) {
  const response = await fetch(`${API_URL}/api/disputes`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || 'Failed to create dispute');
  }
  return response.json();
}

export async function getUser(walletAddress: string) {
  const response = await fetch(`${API_URL}/api/users/wallet/${walletAddress}`);
  if (!response.ok) throw new Error('Failed to fetch user');
  return response.json();
}

export async function getDisputes() {
  const response = await fetch(`${API_URL}/api/disputes`);
  if (!response.ok) throw new Error('Failed to fetch disputes');
  return response.json();
}

export async function voteOnDispute(disputeId: string, adminAddress: string, vote: 'buyer' | 'seller') {
  const response = await fetch(`${API_URL}/api/disputes/${disputeId}/vote`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ adminAddress, vote }),
  });
  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || 'Failed to vote on dispute');
  }
  return response.json();
}

