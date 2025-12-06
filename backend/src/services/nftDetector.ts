import { createPublicClient, http, getAddress } from 'viem';
import { mainnet, base } from 'viem/chains';
import { erc721Abi, erc1155Abi } from 'viem';

const ETHEREUM_CHAIN_ID = 1;
const BASE_CHAIN_ID = 8453;

export async function checkNFTTransfer(
  contractAddress: string,
  tokenId: string,
  recipientAddress: string,
  chainId: number
): Promise<boolean> {
  try {
    const chain = chainId === ETHEREUM_CHAIN_ID ? mainnet : base;
    const rpcUrl = chainId === ETHEREUM_CHAIN_ID 
      ? process.env.ETHEREUM_RPC_URL || 'https://eth.llamarpc.com'
      : process.env.BASE_RPC_URL || 'https://mainnet.base.org';

    const client = createPublicClient({
      chain,
      transport: http(rpcUrl),
    });

    const address = getAddress(contractAddress);
    const recipient = getAddress(recipientAddress);

    // Try ERC721 first
    try {
      const owner = await client.readContract({
        address,
        abi: erc721Abi,
        functionName: 'ownerOf',
        args: [BigInt(tokenId)],
      });

      return getAddress(owner as string) === recipient;
    } catch (error) {
      // Not ERC721, try ERC1155
      try {
        const balance = await client.readContract({
          address,
          abi: erc1155Abi,
          functionName: 'balanceOf',
          args: [recipient, BigInt(tokenId)],
        });

        return balance > 0n;
      } catch (err) {
        console.error('Error checking NFT transfer:', err);
        return false;
      }
    }
  } catch (error) {
    console.error('Error in checkNFTTransfer:', error);
    return false;
  }
}

