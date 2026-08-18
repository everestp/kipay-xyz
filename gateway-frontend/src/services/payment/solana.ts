import {
  Connection,
  PublicKey,
  Transaction,
  SystemProgram,
  LAMPORTS_PER_SOL,
} from '@solana/web3.js';

import type {
  LinkInvoice,
  PaymentResult,
} from '@/types/payment';

declare global {
  interface Window {
    solana?: any;
  }
}

const SOLANA_RPC =
  'https://api.mainnet-beta.solana.com';

export async function payWithPhantom(
  invoice: LinkInvoice,
): Promise<PaymentResult> {
  const wallet = window.solana;

  if (!wallet) {
    throw new Error(
      'Phantom wallet is not installed.'
    );
  }

  if (!wallet.isPhantom) {
    throw new Error(
      'Please use Phantom wallet.'
    );
  }

  // Connect wallet
  if (!wallet.publicKey) {
    await wallet.connect();
  }

  if (!wallet.publicKey) {
    throw new Error(
      'Unable to connect Phantom wallet.'
    );
  }

  const senderAddress =
    wallet.publicKey.toString();

  const receiverAddress =
    invoice.deposit_address;

  const connection = new Connection(
    SOLANA_RPC,
    'confirmed'
  );

  const recipient =
    new PublicKey(receiverAddress);

  /*
   * Native SOL
   */
  if (invoice.currency === 'SOL') {
    const lamports = Math.round(
      invoice.amount_crypto *
        LAMPORTS_PER_SOL
    );

    const transaction =
      new Transaction().add(
        SystemProgram.transfer({
          fromPubkey: wallet.publicKey,
          toPubkey: recipient,
          lamports,
        })
      );

    const {
      blockhash,
      lastValidBlockHeight,
    } =
      await connection.getLatestBlockhash(
        'confirmed'
      );

    transaction.recentBlockhash =
      blockhash;

    transaction.lastValidBlockHeight =
      lastValidBlockHeight;

    transaction.feePayer =
      wallet.publicKey;

    /*
     * Ask Phantom to sign.
     */
    const signed =
      await wallet.signTransaction(
        transaction
      );

    /*
     * Send signed transaction.
     */
    const txHash =
      await connection.sendRawTransaction(
        signed.serialize(),
        {
          skipPreflight: false,
        }
      );

    /*
     * Wait for confirmation.
     */
    const confirmation =
      await connection.confirmTransaction(
        {
          signature: txHash,
          blockhash,
          lastValidBlockHeight,
        },
        'confirmed'
      );

    if (confirmation.value.err) {
      throw new Error(
        'Solana transaction failed.'
      );
    }

    /*
     * Get slot.
     */
    const tx =
      await connection.getTransaction(
        txHash,
        {
          commitment: 'confirmed',
          maxSupportedTransactionVersion: 0,
        }
      );

    return {
      txHash,
      senderAddress,
      receiverAddress,
      blockNumber: tx?.slot ?? 0,
      network: 'solana',
    };
  }

  /*
   * Token payments will be handled separately.
   */
  if (
    invoice.currency === 'USDC' ||
    invoice.currency === 'USDT'
  ) {
    throw new Error(
      `${invoice.currency} SPL payment is not implemented yet.`
    );
  }

  throw new Error(
    `Unsupported Solana currency: ${invoice.currency}`
  );
}
