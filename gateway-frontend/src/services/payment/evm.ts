import { ethers } from 'ethers';

import type {
  LinkInvoice,
  PaymentResult,
} from '@/types/payment';

declare global {
  interface Window {
    ethereum?: any;
  }
}

export async function payWithMetaMask(
  invoice: LinkInvoice,
): Promise<PaymentResult> {
  const ethereum = window.ethereum;

  if (!ethereum) {
    throw new Error(
      'MetaMask is not installed.'
    );
  }

  /*
   * Connect wallet.
   */
  const provider =
    new ethers.BrowserProvider(
      ethereum
    );

  await provider.send(
    'eth_requestAccounts',
    []
  );

  const signer =
    await provider.getSigner();

  const senderAddress =
    await signer.getAddress();

  const receiverAddress =
    invoice.deposit_address;

  /*
   * Native ETH
   */
  if (
    invoice.currency === 'ETH' &&
    invoice.network === 'ethereum'
  ) {
    const tx =
      await signer.sendTransaction({
        to: receiverAddress,
        value: ethers.parseEther(
          invoice.amount_crypto.toString()
        ),
      });

    const receipt =
      await tx.wait();

    if (!receipt) {
      throw new Error(
        'Transaction receipt not found.'
      );
    }

    if (receipt.status !== 1) {
      throw new Error(
        'Ethereum transaction failed.'
      );
    }

    return {
      txHash: tx.hash,
      senderAddress,
      receiverAddress,
      blockNumber:
        receipt.blockNumber,
      network: 'ethereum',
    };
  }

  /*
   * Native POL
   *
   * Polygon now uses POL as its native token.
   */
  if (
    invoice.currency === 'POL' &&
    invoice.network === 'polygon'
  ) {
    const tx =
      await signer.sendTransaction({
        to: receiverAddress,
        value: ethers.parseEther(
          invoice.amount_crypto.toString()
        ),
      });

    const receipt =
      await tx.wait();

    if (!receipt) {
      throw new Error(
        'Transaction receipt not found.'
      );
    }

    if (receipt.status !== 1) {
      throw new Error(
        'Polygon transaction failed.'
      );
    }

    return {
      txHash: tx.hash,
      senderAddress,
      receiverAddress,
      blockNumber:
        receipt.blockNumber,
      network: 'polygon',
    };
  }

  /*
   * ERC20 later.
   */
  if (
    invoice.currency === 'USDC' ||
    invoice.currency === 'USDT'
  ) {
    throw new Error(
      `${invoice.currency} ERC20 payment is not implemented yet.`
    );
  }

  throw new Error(
    `Unsupported EVM payment: ${invoice.currency} on ${invoice.network}`
  );
}
