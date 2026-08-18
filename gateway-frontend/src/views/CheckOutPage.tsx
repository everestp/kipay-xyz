import { useEffect, useRef, useState } from 'react';
import { useParams } from 'react-router-dom';

import {
  AlertCircle,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Loader2,
  ShieldCheck,
  Wallet,
} from 'lucide-react';

import { QRCodeSVG } from 'qrcode.react';

import {
  Connection,
  PublicKey,
  Transaction,
  SystemProgram,
  LAMPORTS_PER_SOL,
  TransactionInstruction,
} from '@solana/web3.js';

import {
  BrowserProvider,
  Contract,
  parseEther,
  parseUnits,
} from 'ethers';

import { invoicesApi } from '@/api/invoice';
import { paymentLinksApi } from '@/api/paymentLinks';

// ============================================================
// CONSTANTS
// ============================================================

/*
 * IMPORTANT
 *
 * This is the origin of your hosted checkout application.
 *
 * Example:
 * https://checkout.kipay.xyz
 *
 * Do NOT set this to the merchant website.
 */
const CHECKOUT_ORIGIN =
  window.location.origin;

/*
 * Solana RPCs.
 *
 * Replace these with your own production RPC infrastructure.
 */
const SOLANA_DEVNET_RPC =
  'https://api.devnet.solana.com';

const SOLANA_MAINNET_RPC =
  'https://api.mainnet-beta.solana.com';

const SOLANA_TOKEN_PROGRAM_ID =
  new PublicKey(
    'TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA',
  );

const SOLANA_ASSOCIATED_TOKEN_PROGRAM_ID =
  new PublicKey(
    'ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL',
  );

const ERC20_ABI = [
  'function transfer(address to, uint256 amount) returns (bool)',
  'function decimals() view returns (uint8)',
];

const TOKEN_ADDRESSES = {
  ethereum: {
    USDC:
      '0x1c7D4B196Cb0C7B01d743Fbc6116a902379C7238',
    USDT:
      '0xaA8E23Fb1079EA71e0a56F48a2aA51851D8433D0',
  },

  polygon: {
    USDC:
      '0x2791Bca1f2de4661ED88A30C99A7a9449Aa84174',
    USDT:
      '0xc2132D05D31c914a87C6611C10748AEb04B58e8F',
  },
} as const;

/*
 * NOTE:
 *
 * ethereum currently means Sepolia in your existing code.
 *
 * If you want Ethereum MAINNET, use:
 *
 * '0x1'
 *
 * and production Ethereum token addresses.
 */
const EVM_CHAIN_IDS = {
  ethereum: '0xaa36a7',
  polygon: '0x89',
} as const;

// ============================================================
// TYPES
// ============================================================

type InvoiceStatus =
  | 'PENDING'
  | 'DETECTED'
  | 'CONFIRMED'
  | 'EXPIRED'
  | 'FAILED';

interface Invoice {
  invoice_id: string;
  merchant_id: string;

  /*
   * If your backend includes these, they will
   * automatically be passed to the merchant.
   */
  order_id?: string;
  description?: string;
  merchant_name?: string;

  amount_usd: number;

  currency: string;
  network: string;

  amount_crypto: number;

  status: InvoiceStatus;

  deposit_address: string;
  qr_code_data: string;

  expires_at: string;

  token_address?: string;
  token_decimals?: number;

  solana_cluster?: 'devnet' | 'mainnet-beta';

  created_at?: string;
  updated_at?: string;
}

type Step =
  | 'loading'
  | 'payment'
  | 'processing'
  | 'success'
  | 'error';

interface OnChainResult {
  txHash: string;
  senderAddress: string;
  receiverAddress: string;
  blockNumber: number;
}

interface MerchantPaymentResult {
  source: 'kipay-checkout';

  event: 'PAYMENT_CONFIRMED';

  version: '1';

  confirmedAt: string;

  invoice: {
    invoiceId: string;
    merchantId: string;
    orderId: string | null;
    status: InvoiceStatus;

    amountUsd: number;
    amountCrypto: number;

    currency: string;
    network: string;

    depositAddress: string;

    expiresAt: string;

    tokenAddress: string | null;
    tokenDecimals: number | null;

    createdAt: string | null;
    updatedAt: string | null;
  };

  transaction: {
    hash: string;
    senderAddress: string;
    receiverAddress: string;
    blockNumber: number;
  };

  verification: any;
}

// ============================================================
// HELPERS
// ============================================================

function extractErrorMessage(
  error: any,
  fallback: string,
): string {
  return (
    error?.response?.data?.message ||
    error?.message ||
    fallback
  );
}

function detectWalletRejection(
  error: any,
): string | null {
  const code = error?.code;

  const message = String(
    error?.message || '',
  ).toLowerCase();

  const rejected =
    code === 4001 ||
    code === 'ACTION_REJECTED' ||
    message.includes('user rejected') ||
    message.includes('user denied') ||
    message.includes('rejected the request') ||
    message.includes('request rejected');

  return rejected
    ? 'Transaction was cancelled in your wallet.'
    : null;
}

function decimalToBigInt(
  value: number | string,
  decimals: number,
): bigint {
  const text = String(value).trim();

  if (!text) {
    throw new Error('Invalid token amount.');
  }

  if (text.startsWith('-')) {
    throw new Error(
      'Token amount cannot be negative.',
    );
  }

  const parts = text.split('.');

  if (parts.length > 2) {
    throw new Error(
      'Invalid decimal token amount.',
    );
  }

  const whole = parts[0] || '0';
  const fraction = parts[1] || '';

  if (!/^\d+$/.test(whole)) {
    throw new Error(
      'Invalid token amount.',
    );
  }

  if (
    fraction &&
    !/^\d+$/.test(fraction)
  ) {
    throw new Error(
      'Invalid token amount.',
    );
  }

  if (fraction.length > decimals) {
    throw new Error(
      `Amount has more than ${decimals} decimal places.`,
    );
  }

  const normalizedFraction =
    fraction.padEnd(decimals, '0');

  const wholePart =
    BigInt(whole) *
    10n ** BigInt(decimals);

  const fractionPart =
    BigInt(
      normalizedFraction || '0',
    );

  return wholePart + fractionPart;
}

function encodeUint64LE(
  value: bigint,
): Uint8Array {
  if (
    value < 0n ||
    value >
    18446744073709551615n
  ) {
    throw new Error(
      'uint64 value out of range.',
    );
  }

  const bytes =
    new Uint8Array(8);

  let remaining = value;

  for (
    let i = 0;
    i < 8;
    i += 1
  ) {
    bytes[i] =
      Number(
        remaining & 255n,
      );

    remaining >>= 8n;
  }

  return bytes;
}

function getAssociatedTokenAddress(
  owner: PublicKey,
  mint: PublicKey,
): PublicKey {
  const [address] =
    PublicKey.findProgramAddressSync(
      [
        owner.toBuffer(),
        SOLANA_TOKEN_PROGRAM_ID.toBuffer(),
        mint.toBuffer(),
      ],
      SOLANA_ASSOCIATED_TOKEN_PROGRAM_ID,
    );

  return address;
}

function createAssociatedTokenAccountIdempotentInstruction(
  payer: PublicKey,
  owner: PublicKey,
  mint: PublicKey,
  associatedTokenAccount: PublicKey,
): TransactionInstruction {
  return new TransactionInstruction({
    programId:
      SOLANA_ASSOCIATED_TOKEN_PROGRAM_ID,

    keys: [
      {
        pubkey: payer,
        isSigner: true,
        isWritable: true,
      },
      {
        pubkey: associatedTokenAccount,
        isSigner: false,
        isWritable: true,
      },
      {
        pubkey: owner,
        isSigner: false,
        isWritable: false,
      },
      {
        pubkey: mint,
        isSigner: false,
        isWritable: false,
      },
      {
        pubkey: SystemProgram.programId,
        isSigner: false,
        isWritable: false,
      },
      {
        pubkey: SOLANA_TOKEN_PROGRAM_ID,
        isSigner: false,
        isWritable: false,
      },
    ],

    data: new Uint8Array([1]),
  });
}

function createTransferCheckedInstruction(
  source: PublicKey,
  mint: PublicKey,
  destination: PublicKey,
  owner: PublicKey,
  amount: bigint,
  decimals: number,
): TransactionInstruction {
  const data =
    new Uint8Array(10);

  data[0] = 12;

  data.set(
    encodeUint64LE(amount),
    1,
  );

  data[9] = decimals;

  return new TransactionInstruction({
    programId:
      SOLANA_TOKEN_PROGRAM_ID,

    keys: [
      {
        pubkey: source,
        isSigner: false,
        isWritable: true,
      },
      {
        pubkey: mint,
        isSigner: false,
        isWritable: false,
      },
      {
        pubkey: destination,
        isSigner: false,
        isWritable: true,
      },
      {
        pubkey: owner,
        isSigner: true,
        isWritable: false,
      },
    ],

    data,
  });
}

// ============================================================
// SOLANA CONNECTION
// ============================================================

function getSolanaConnection(
  invoice: Invoice,
) {
  const cluster =
    invoice.solana_cluster ||
    'devnet';

  return new Connection(
    cluster === 'mainnet-beta'
      ? SOLANA_MAINNET_RPC
      : SOLANA_DEVNET_RPC,

    'confirmed',
  );
}

// ============================================================
// CHECKOUT PAGE
// ============================================================

export default function CheckoutPage() {
  const { invoiceId } =
    useParams<{
      invoiceId: string;
    }>();

  const [invoice, setInvoice] =
    useState<Invoice | null>(null);

  const [step, setStep] =
    useState<Step>('loading');

  const [error, setError] =
    useState('');

  const [copied, setCopied] =
    useState(false);

  const [timeLeft, setTimeLeft] =
    useState(0);

  const [processingStatus, setProcessingStatus] =
    useState(
      'Confirming transaction...',
    );

  const [settlementResponse, setSettlementResponse] =
    useState<any>(null);

  /*
   * Complete payment result that will be
   * delivered to the merchant.
   */
  const [merchantResult, setMerchantResult] =
    useState<MerchantPaymentResult | null>(
      null,
    );

  const paymentInProgressRef =
    useRef(false);

  const isMountedRef =
    useRef(true);

  /*
   * Prevent sending SUCCESS twice.
   */
  const successSentRef =
    useRef(false);

  // ==========================================================
  // MOUNT GUARD
  // ==========================================================

  useEffect(() => {
    isMountedRef.current = true;

    return () => {
      isMountedRef.current = false;
    };
  }, []);

  // ==========================================================
  // LOAD INVOICE
  // ==========================================================

  useEffect(() => {
    if (!invoiceId) {
      setError(
        'Invoice ID is missing.',
      );

      setStep('error');

      return;
    }

    let cancelled = false;

    async function loadInvoice() {
      try {
        setStep('loading');
        setError('');

        const response =
          await invoicesApi.getDirectInvoice(
            invoiceId,
          );

        if (cancelled) {
          return;
        }

        if (
          !response?.success ||
          !response?.data
        ) {
          throw new Error(
            response?.message ||
            'Invoice not found.',
          );
        }

        const data =
          response.data as Invoice;

        if (!data.invoice_id) {
          throw new Error(
            'Invalid invoice returned by backend.',
          );
        }

        if (!data.deposit_address) {
          throw new Error(
            'Invoice deposit address is missing.',
          );
        }

        if (!data.expires_at) {
          throw new Error(
            'Invoice expiration is missing.',
          );
        }

        setInvoice(data);

        if (
          data.status === 'CONFIRMED'
        ) {
          setStep('success');
          return;
        }

        if (
          data.status === 'EXPIRED' ||
          data.status === 'FAILED'
        ) {
          setError(
            data.status === 'EXPIRED'
              ? 'This invoice has expired.'
              : 'This payment has failed.',
          );

          setStep('error');

          return;
        }

        setStep('payment');

      } catch (err: any) {
        if (cancelled) {
          return;
        }

        console.error(
          '[Checkout] Invoice load error:',
          err,
        );

        setError(
          extractErrorMessage(
            err,
            'Failed to load invoice.',
          ),
        );

        setStep('error');
      }
    }

    loadInvoice();

    return () => {
      cancelled = true;
    };
  }, [invoiceId]);

  // ==========================================================
  // COUNTDOWN
  // ==========================================================

  useEffect(() => {
    if (!invoice) {
      return;
    }

    const update = () => {
      if (
        paymentInProgressRef.current
      ) {
        return;
      }

      const expires =
        new Date(
          invoice.expires_at,
        ).getTime();

      const remaining =
        Math.max(
          0,
          Math.floor(
            (expires -
              Date.now()) /
            1000,
          ),
        );

      setTimeLeft(remaining);

      if (
        remaining <= 0 &&
        invoice.status === 'PENDING'
      ) {
        setError(
          'This invoice has expired.',
        );

        setStep('error');

        setInvoice(
          previous =>
            previous
              ? {
                ...previous,
                status:
                  'EXPIRED',
              }
              : previous,
        );
      }
    };

    update();

    const timer =
      window.setInterval(
        update,
        1000,
      );

    return () => {
      window.clearInterval(timer);
    };
  }, [invoice]);

  // ==========================================================
  // COPY ADDRESS
  // ==========================================================

  async function copyAddress() {
    if (!invoice) {
      return;
    }

    try {
      await navigator.clipboard.writeText(
        invoice.deposit_address,
      );

      setCopied(true);

      window.setTimeout(() => {
        if (isMountedRef.current) {
          setCopied(false);
        }
      }, 1500);

    } catch (err) {
      console.error(
        'Failed to copy address:',
        err,
      );
    }
  }

  // ==========================================================
  // SEND MESSAGE TO MERCHANT SDK
  // ==========================================================

  function getMerchantOrigin(): string {
    /*
     * When embedded in an iframe,
     * document.referrer normally contains
     * the merchant page URL.
     *
     * The SDK should also ideally pass:
     *
     * ?merchant_origin=https://merchant.com
     *
     * on the checkout URL.
     */

    try {
      const params =
        new URLSearchParams(
          window.location.search,
        );

      const explicitOrigin =
        params.get(
          'merchant_origin',
        );

      if (explicitOrigin) {
        const parsed =
          new URL(
            explicitOrigin,
          );

        return parsed.origin;
      }
    } catch {
      // Continue to referrer fallback.
    }

    try {
      if (
        document.referrer
      ) {
        return new URL(
          document.referrer,
        ).origin;
      }
    } catch {
      // Continue.
    }

    /*
     * If the checkout is opened directly,
     * there is no merchant parent.
     */
    return '';
  }

  function sendMessage(
    type: string,
    data?: any,
  ) {
    if (
      window.parent === window
    ) {
      return;
    }

    const merchantOrigin =
      getMerchantOrigin();

    /*
     * We prefer a specific target origin.
     *
     * Do NOT blindly use '*' when you can
     * determine the merchant origin.
     */
    if (!merchantOrigin) {
      console.warn(
        '[Kipay] Merchant origin could not be determined.',
      );

      return;
    }

    window.parent.postMessage(
      {
        source:
          'kipay-checkout',

        type,

        data,
      },
      merchantOrigin,
    );
  }

  // ==========================================================
  // SOL PAYMENT
  // ==========================================================

  async function sendSolPayment(): Promise<OnChainResult> {
    if (!invoice) {
      throw new Error(
        'Invoice not available.',
      );
    }

    const wallet =
      (window as any).solana;

    if (
      !wallet ||
      !wallet.isPhantom
    ) {
      throw new Error(
        'Phantom wallet was not detected. Please install Phantom.',
      );
    }

    await wallet.connect();

    if (!wallet.publicKey) {
      throw new Error(
        'Unable to connect Phantom wallet.',
      );
    }

    const sender =
      wallet.publicKey as PublicKey;

    const receiver =
      new PublicKey(
        invoice.deposit_address,
      );

    const connection =
      getSolanaConnection(
        invoice,
      );

    const amount =
      Number(
        invoice.amount_crypto,
      );

    if (
      !Number.isFinite(amount) ||
      amount <= 0
    ) {
      throw new Error(
        'Invalid SOL amount.',
      );
    }

    const lamports =
      Math.round(
        amount *
        LAMPORTS_PER_SOL,
      );

    if (lamports <= 0) {
      throw new Error(
        'Invalid SOL amount.',
      );
    }

    const {
      blockhash,
      lastValidBlockHeight,
    } =
      await connection.getLatestBlockhash(
        'confirmed',
      );

    const transaction =
      new Transaction();

    transaction.add(
      SystemProgram.transfer({
        fromPubkey: sender,
        toPubkey: receiver,
        lamports,
      }),
    );

    transaction.recentBlockhash =
      blockhash;

    transaction.lastValidBlockHeight =
      lastValidBlockHeight;

    transaction.feePayer =
      sender;

    const signed =
      await wallet.signTransaction(
        transaction,
      );

    const txHash =
      await connection.sendRawTransaction(
        signed.serialize(),
        {
          skipPreflight: false,
          maxRetries: 3,
        },
      );

    const confirmation =
      await connection.confirmTransaction(
        {
          signature: txHash,
          blockhash,
          lastValidBlockHeight,
        },
        'confirmed',
      );

    if (
      confirmation.value.err
    ) {
      throw new Error(
        'Solana transaction failed.',
      );
    }

    const tx =
      await connection.getTransaction(
        txHash,
        {
          commitment:
            'confirmed',

          maxSupportedTransactionVersion: 0,
        },
      );

    return {
      txHash,

      senderAddress:
        sender.toBase58(),

      receiverAddress:
        receiver.toBase58(),

      blockNumber:
        tx?.slot ?? 0,
    };
  }

  // ==========================================================
  // SOLANA TOKEN PAYMENT
  // ==========================================================

  async function sendSolanaTokenPayment(): Promise<OnChainResult> {
    if (!invoice) {
      throw new Error(
        'Invoice not available.',
      );
    }

    const wallet =
      (window as any).solana;

    if (
      !wallet ||
      !wallet.isPhantom
    ) {
      throw new Error(
        'Phantom wallet was not detected. Please install Phantom.',
      );
    }

    await wallet.connect();

    if (!wallet.publicKey) {
      throw new Error(
        'Unable to connect Phantom wallet.',
      );
    }

    if (!invoice.token_address) {
      throw new Error(
        `${invoice.currency} token mint was not provided by the invoice.`,
      );
    }

    const decimals =
      invoice.token_decimals ??
      6;

    const connection =
      getSolanaConnection(
        invoice,
      );

    const sender =
      wallet.publicKey as PublicKey;

    const mint =
      new PublicKey(
        invoice.token_address,
      );

    const receiverOwner =
      new PublicKey(
        invoice.deposit_address,
      );

    const sourceAta =
      getAssociatedTokenAddress(
        sender,
        mint,
      );

    const destinationAta =
      getAssociatedTokenAddress(
        receiverOwner,
        mint,
      );

    const sourceAccount =
      await connection.getAccountInfo(
        sourceAta,
        'confirmed',
      );

    if (!sourceAccount) {
      throw new Error(
        `Your wallet does not have a ${invoice.currency} token account.`,
      );
    }

    const rawAmount =
      decimalToBigInt(
        invoice.amount_crypto,
        decimals,
      );

    const {
      blockhash,
      lastValidBlockHeight,
    } =
      await connection.getLatestBlockhash(
        'confirmed',
      );

    const transaction =
      new Transaction();

    const destinationAccount =
      await connection.getAccountInfo(
        destinationAta,
        'confirmed',
      );

    if (!destinationAccount) {
      transaction.add(
        createAssociatedTokenAccountIdempotentInstruction(
          sender,
          receiverOwner,
          mint,
          destinationAta,
        ),
      );
    }

    transaction.add(
      createTransferCheckedInstruction(
        sourceAta,
        mint,
        destinationAta,
        sender,
        rawAmount,
        decimals,
      ),
    );

    transaction.recentBlockhash =
      blockhash;

    transaction.lastValidBlockHeight =
      lastValidBlockHeight;

    transaction.feePayer =
      sender;

    const signed =
      await wallet.signTransaction(
        transaction,
      );

    const txHash =
      await connection.sendRawTransaction(
        signed.serialize(),
        {
          skipPreflight: false,
          maxRetries: 3,
        },
      );

    const confirmation =
      await connection.confirmTransaction(
        {
          signature: txHash,
          blockhash,
          lastValidBlockHeight,
        },
        'confirmed',
      );

    if (
      confirmation.value.err
    ) {
      throw new Error(
        'Solana token transaction failed.',
      );
    }

    const tx =
      await connection.getTransaction(
        txHash,
        {
          commitment:
            'confirmed',

          maxSupportedTransactionVersion: 0,
        },
      );

    return {
      txHash,

      senderAddress:
        sender.toBase58(),

      receiverAddress:
        receiverOwner.toBase58(),

      blockNumber:
        tx?.slot ?? 0,
    };
  }

  // ==========================================================
  // EVM NETWORK
  // ==========================================================

  async function ensureEvmNetwork(
    ethereum: any,
    network:
      | 'ethereum'
      | 'polygon',
  ) {
    const expectedChainId =
      EVM_CHAIN_IDS[
      network
      ];

    const currentChainId =
      await ethereum.request({
        method:
          'eth_chainId',
      });

    if (
      String(
        currentChainId,
      ).toLowerCase() ===
      expectedChainId.toLowerCase()
    ) {
      return;
    }

    try {
      await ethereum.request({
        method:
          'wallet_switchEthereumChain',

        params: [
          {
            chainId:
              expectedChainId,
          },
        ],
      });

    } catch (err: any) {
      if (err?.code !== 4902) {
        throw err;
      }

      if (
        network ===
        'ethereum'
      ) {
        await ethereum.request({
          method:
            'wallet_addEthereumChain',

          params: [
            {
              chainId:
                '0xaa36a7',

              chainName:
                'Sepolia',

              nativeCurrency: {
                name:
                  'Sepolia ETH',

                symbol:
                  'ETH',

                decimals: 18,
              },

              rpcUrls: [
                'https://rpc.sepolia.org',
              ],

              blockExplorerUrls: [
                'https://sepolia.etherscan.io',
              ],
            },
          ],
        });

      } else {
        await ethereum.request({
          method:
            'wallet_addEthereumChain',

          params: [
            {
              chainId:
                '0x89',

              chainName:
                'Polygon Mainnet',

              nativeCurrency: {
                name:
                  'POL',

                symbol:
                  'POL',

                decimals: 18,
              },

              rpcUrls: [
                'https://polygon-rpc.com',
              ],

              blockExplorerUrls: [
                'https://polygonscan.com',
              ],
            },
          ],
        });
      }
    }
  }

  // ==========================================================
  // EVM NATIVE
  // ==========================================================

  async function sendEvmNativePayment(): Promise<OnChainResult> {
    if (!invoice) {
      throw new Error(
        'Invoice not available.',
      );
    }

    const ethereum =
      (window as any).ethereum;

    if (!ethereum) {
      throw new Error(
        'MetaMask or another EVM wallet was not detected.',
      );
    }

    if (
      invoice.network !==
      'ethereum' &&
      invoice.network !==
      'polygon'
    ) {
      throw new Error(
        'Invalid EVM network.',
      );
    }

    await ensureEvmNetwork(
      ethereum,
      invoice.network,
    );

    const provider =
      new BrowserProvider(
        ethereum,
      );

    await provider.send(
      'eth_requestAccounts',
      [],
    );

    const signer =
      await provider.getSigner();

    const senderAddress =
      await signer.getAddress();

    const receiverAddress =
      invoice.deposit_address;

    const amount =
      String(
        invoice.amount_crypto,
      );

    if (
      !Number.isFinite(
        Number(amount),
      ) ||
      Number(amount) <= 0
    ) {
      throw new Error(
        'Invalid payment amount.',
      );
    }

    const tx =
      await signer.sendTransaction({
        to:
          receiverAddress,

        value:
          parseEther(amount),
      });

    const receipt =
      await tx.wait();

    if (!receipt) {
      throw new Error(
        'Transaction receipt was not returned.',
      );
    }

    if (
      receipt.status !== 1
    ) {
      throw new Error(
        'EVM transaction failed.',
      );
    }

    return {
      txHash: tx.hash,

      senderAddress,

      receiverAddress,

      blockNumber:
        Number(
          receipt.blockNumber,
        ),
    };
  }

  // ==========================================================
  // EVM ERC20
  // ==========================================================

  async function sendEvmTokenPayment(): Promise<OnChainResult> {
    if (!invoice) {
      throw new Error(
        'Invoice not available.',
      );
    }

    const ethereum =
      (window as any).ethereum;

    if (!ethereum) {
      throw new Error(
        'MetaMask or another EVM wallet was not detected.',
      );
    }

    if (
      invoice.network !==
      'ethereum' &&
      invoice.network !==
      'polygon'
    ) {
      throw new Error(
        'Invalid EVM network.',
      );
    }

    await ensureEvmNetwork(
      ethereum,
      invoice.network,
    );

    const tokenAddress =
      invoice.token_address ||
      TOKEN_ADDRESSES[
      invoice.network
      ]?.[
      invoice.currency as
      | 'USDC'
      | 'USDT'
      ];

    if (!tokenAddress) {
      throw new Error(
        `${invoice.currency} token contract is not configured for ${invoice.network}.`,
      );
    }

    const provider =
      new BrowserProvider(
        ethereum,
      );

    await provider.send(
      'eth_requestAccounts',
      [],
    );

    const signer =
      await provider.getSigner();

    const senderAddress =
      await signer.getAddress();

    const receiverAddress =
      invoice.deposit_address;

    const tokenContract =
      new Contract(
        tokenAddress,
        ERC20_ABI,
        signer,
      );

    const decimals =
      invoice.token_decimals ??
      Number(
        await tokenContract.decimals(),
      );

    const amount =
      parseUnits(
        String(
          invoice.amount_crypto,
        ),
        decimals,
      );

    if (amount <= 0n) {
      throw new Error(
        'Invalid token amount.',
      );
    }

    const tx =
      await tokenContract.transfer(
        receiverAddress,
        amount,
      );

    const receipt =
      await tx.wait();

    if (!receipt) {
      throw new Error(
        'Token transaction receipt was not returned.',
      );
    }

    if (
      receipt.status !== 1
    ) {
      throw new Error(
        'Token transaction failed.',
      );
    }

    return {
      txHash: tx.hash,

      senderAddress,

      receiverAddress,

      blockNumber:
        Number(
          receipt.blockNumber,
        ),
    };
  }

  // ==========================================================
  // VERIFY PAYMENT
  // ==========================================================

  async function verifyPayment(
    result: OnChainResult,
  ) {
    if (!invoice) {
      throw new Error(
        'Invoice not available.',
      );
    }

    const settlementPayload = {
      invoice_id:
        invoice.invoice_id,

      tx_hash:
        result.txHash,

      network:
        invoice.network,

      amount_paid:
        invoice.amount_crypto,

      currency:
        invoice.currency,

      sender_address:
        result.senderAddress,

      receiver_address:
        result.receiverAddress,

      block_number:
        result.blockNumber,
    };

    let verifyResponse: any =
      null;

    let lastError: any =
      null;

    for (
      let attempt = 1;
      attempt <= 8;
      attempt++
    ) {
      if (
        !isMountedRef.current
      ) {
        return null;
      }

      try {
        if (attempt > 1) {
          const delay =
            Math.min(
              1200 * attempt,
              5000,
            );

          await new Promise(
            resolve =>
              setTimeout(
                resolve,
                delay,
              ),
          );
        } else {
          await new Promise(
            resolve =>
              setTimeout(
                resolve,
                2500,
              ),
          );
        }

        console.log(
          `[Payment Verification] Attempt ${attempt}`,
        );

        verifyResponse =
          await paymentLinksApi.verifyAPIInvoicePayment(
            settlementPayload,
          );

        console.log(
          '[Payment Verification] Response:',
          verifyResponse,
        );

        if (
          verifyResponse?.success
        ) {
          break;
        }

        lastError =
          new Error(
            verifyResponse?.message ||
            'Backend payment verification failed.',
          );

      } catch (err: any) {
        console.warn(
          `[Payment Verification] Attempt ${attempt} failed:`,
          err,
        );

        lastError = err;
      }
    }

    if (
      !verifyResponse?.success
    ) {
      throw (
        lastError ||
        new Error(
          'Payment verification failed after multiple attempts.',
        )
      );
    }

    return verifyResponse;
  }

  // ==========================================================
  // BUILD MERCHANT RESULT
  // ==========================================================

  function buildMerchantResult(
    result: OnChainResult,
    verification: any,
  ): MerchantPaymentResult {
    if (!invoice) {
      throw new Error(
        'Invoice not available.',
      );
    }

    return {
      source:
        'kipay-checkout',

      event:
        'PAYMENT_CONFIRMED',

      version:
        '1',

      confirmedAt:
        new Date().toISOString(),

      invoice: {
        invoiceId:
          invoice.invoice_id,

        merchantId:
          invoice.merchant_id,

        orderId:
          invoice.order_id ||
          null,

        status:
          'CONFIRMED',

        amountUsd:
          invoice.amount_usd,

        amountCrypto:
          invoice.amount_crypto,

        currency:
          invoice.currency,

        network:
          invoice.network,

        depositAddress:
          invoice.deposit_address,

        expiresAt:
          invoice.expires_at,

        tokenAddress:
          invoice.token_address ||
          null,

        tokenDecimals:
          invoice.token_decimals ??
          null,

        createdAt:
          invoice.created_at ||
          null,

        updatedAt:
          invoice.updated_at ||
          null,
      },

      transaction: {
        hash:
          result.txHash,

        senderAddress:
          result.senderAddress,

        receiverAddress:
          result.receiverAddress,

        blockNumber:
          result.blockNumber,
      },

      verification,
    };
  }

  // ==========================================================
  // PAY
  // ==========================================================

  async function handlePay() {
    if (
      paymentInProgressRef.current
    ) {
      return;
    }

    if (!invoice) {
      return;
    }

    if (timeLeft <= 0) {
      setError(
        'This invoice has expired.',
      );

      setStep('error');

      return;
    }

    paymentInProgressRef.current =
      true;

    setStep('processing');

    setError('');

    setSettlementResponse(
      null,
    );

    setMerchantResult(null);

    setProcessingStatus(
      'Confirming transaction...',
    );

    try {
      let result: OnChainResult;

      // ======================================================
      // SOLANA
      // ======================================================

      if (
        invoice.network ===
        'solana'
      ) {
        if (
          invoice.currency ===
          'SOL'
        ) {
          result =
            await sendSolPayment();
        } else {
          result =
            await sendSolanaTokenPayment();
        }

        // ======================================================
        // EVM
        // ======================================================

      } else if (
        invoice.network ===
        'ethereum' ||
        invoice.network ===
        'polygon'
      ) {
        const isNative =
          invoice.currency ===
          'ETH' ||
          invoice.currency ===
          'POL';

        if (isNative) {
          result =
            await sendEvmNativePayment();
        } else {
          result =
            await sendEvmTokenPayment();
        }

      } else {
        throw new Error(
          `Unsupported network: ${invoice.network}`,
        );
      }

      if (
        !isMountedRef.current
      ) {
        return;
      }

      console.log(
        '[Payment] Blockchain transaction:',
        result,
      );

      // ======================================================
      // VERIFY
      // ======================================================

      setProcessingStatus(
        'Verifying payment...',
      );

      const verifyResponse =
        await verifyPayment(
          result,
        );

      if (
        !verifyResponse ||
        !isMountedRef.current
      ) {
        return;
      }

      console.log(
        '[Payment] Backend verification successful:',
        verifyResponse,
      );

      /*
       * Store backend response.
       */
      setSettlementResponse(
        verifyResponse,
      );

      /*
       * Build the complete merchant payload.
       */
      const completeMerchantResult =
        buildMerchantResult(
          result,
          verifyResponse,
        );

      setMerchantResult(
        completeMerchantResult,
      );

      /*
       * IMPORTANT:
       *
       * At this point the backend has confirmed
       * the blockchain payment.
       *
       * Only now do we mark the UI as successful.
       */
      setInvoice(
        previous =>
          previous
            ? {
              ...previous,
              status:
                'CONFIRMED',
            }
            : previous,
      );

      setStep('success');

    } catch (err: any) {
      console.error(
        '[Payment] Error:',
        err,
      );

      if (
        !isMountedRef.current
      ) {
        return;
      }

      const rejection =
        detectWalletRejection(
          err,
        );

      setError(
        rejection ||
        extractErrorMessage(
          err,
          'Payment failed.',
        ),
      );

      setStep('error');

    } finally {
      paymentInProgressRef.current =
        false;
    }
  }

  // ==========================================================
  // SUCCESS -> MERCHANT
  // ==========================================================

  function handleSuccessDone() {
    if (
      !invoice ||
      !merchantResult
    ) {
      return;
    }

    /*
     * Prevent double-click from sending
     * two SUCCESS messages.
     */
    if (
      successSentRef.current
    ) {
      return;
    }

    successSentRef.current =
      true;

    console.log(
      '[Kipay] Sending confirmed payment to merchant:',
      merchantResult,
    );

    /*
     * THIS is what your checkout.js receives.
     */
    sendMessage(
      'SUCCESS',
      merchantResult,
    );
  }

  // ==========================================================
  // DISMISS
  // ==========================================================

  function handleDismiss() {
    sendMessage(
      'DISMISS',
    );
  }

  // ==========================================================
  // LOADING
  // ==========================================================

  if (step === 'loading') {
    return (
      <Page>
        <Loader2
          className="
            h-8
            w-8
            animate-spin
            text-indigo-400
          "
        />

        <h2 className="text-lg font-bold">
          Loading checkout
        </h2>

        <p className="text-sm text-white/50">
          Securing your payment...
        </p>
      </Page>
    );
  }

  // ==========================================================
  // ERROR
  // ==========================================================

  if (step === 'error') {
    return (
      <>
        <style>{`
          @keyframes kipayErrorIn {
            from {
              opacity: 0;
              transform: translateY(12px) scale(.97);
            }
            to {
              opacity: 1;
              transform: translateY(0) scale(1);
            }
          }

          .kipay-error-animation {
            animation: kipayErrorIn .35s ease-out both;
          }
        `}</style>

        <div className="kipay-error-animation">
          <Page>
            <div
              className="
                rounded-full
                bg-red-500/10
                p-4
              "
            >
              <AlertCircle
                className="
                  h-8
                  w-8
                  text-red-400
                "
              />
            </div>

            <h2 className="text-xl font-bold">
              Payment Unavailable
            </h2>

            <p
              className="
                max-w-sm
                text-center
                text-sm
                text-white/50
              "
            >
              {error}
            </p>

            <div className="flex gap-3">
              {invoice &&
                invoice.status !==
                'EXPIRED' &&
                timeLeft > 0 && (
                  <button
                    onClick={() =>
                      setStep(
                        'payment',
                      )
                    }
                    className="
                      rounded-xl
                      bg-indigo-500
                      px-5
                      py-3
                      text-sm
                      font-bold
                    "
                  >
                    Try Again
                  </button>
                )}

              <button
                onClick={
                  handleDismiss
                }
                className="
                  rounded-xl
                  bg-white
                  px-5
                  py-3
                  text-sm
                  font-bold
                  text-black
                "
              >
                Close
              </button>
            </div>
          </Page>
        </div>
      </>
    );
  }

  // ==========================================================
  // SUCCESS
  // ==========================================================

  if (step === 'success') {
    return (
      <>
        <style>{`
          @keyframes kipaySuccessBackdrop {
            from {
              opacity: 0;
            }
            to {
              opacity: 1;
            }
          }

          @keyframes kipaySuccessCard {
            0% {
              opacity: 0;
              transform: translateY(18px) scale(.96);
            }
            100% {
              opacity: 1;
              transform: translateY(0) scale(1);
            }
          }

          @keyframes kipaySuccessCircle {
            0% {
              transform: scale(0);
              opacity: 0;
            }
            60% {
              transform: scale(1.12);
              opacity: 1;
            }
            100% {
              transform: scale(1);
              opacity: 1;
            }
          }

          @keyframes kipaySuccessCheck {
            0% {
              stroke-dashoffset: 60;
              opacity: 0;
            }
            40% {
              opacity: 1;
            }
            100% {
              stroke-dashoffset: 0;
              opacity: 1;
            }
          }

          @keyframes kipaySuccessGlow {
            0% {
              box-shadow:
                0 0 0 0 rgba(74, 222, 128, .0);
            }
            50% {
              box-shadow:
                0 0 0 12px rgba(74, 222, 128, .08);
            }
            100% {
              box-shadow:
                0 0 0 20px rgba(74, 222, 128, .0);
            }
          }

          .kipay-success-backdrop {
            animation:
              kipaySuccessBackdrop
              .25s
              ease-out
              both;
          }

          .kipay-success-card {
            animation:
              kipaySuccessCard
              .45s
              cubic-bezier(.22,1,.36,1)
              both;
          }

          .kipay-success-circle {
            animation:
              kipaySuccessCircle
              .55s
              cubic-bezier(.22,1,.36,1)
              both,
              kipaySuccessGlow
              1.8s
              ease-out
              .45s
              both;
          }

          .kipay-success-check {
            stroke-dasharray: 60;
            stroke-dashoffset: 60;
            animation:
              kipaySuccessCheck
              .45s
              ease-out
              .35s
              forwards;
          }

          @media (prefers-reduced-motion: reduce) {
            .kipay-success-backdrop,
            .kipay-success-card,
            .kipay-success-circle,
            .kipay-success-check {
              animation: none !important;
            }

            .kipay-success-check {
              stroke-dashoffset: 0;
              opacity: 1;
            }
          }
        `}</style>

        <div className="kipay-success-backdrop">
          <Page>
            <div className="kipay-success-card flex w-full flex-col items-center gap-4">

              {/* SUCCESS ICON */}

              <div
                className="
                  kipay-success-circle
                  rounded-full
                  bg-green-500/10
                  p-5
                "
              >
                <CheckCircle2
                  className="
                    h-10
                    w-10
                    text-green-400
                  "
                />
              </div>

              {/* TITLE */}

              <h2 className="text-2xl font-bold">
                Payment Successful
              </h2>

              <p className="text-sm text-white/50">
                Your payment has been
                confirmed by Kipay.
              </p>

              {/* CONFIRMED BADGE */}

              <div
                className="
                  flex
                  items-center
                  gap-2
                  rounded-full
                  border
                  border-green-500/20
                  bg-green-500/10
                  px-3
                  py-1.5
                  text-xs
                  font-semibold
                  text-green-400
                "
              >
                <Check
                  className="
                    h-3.5
                    w-3.5
                  "
                />

                Payment confirmed
              </div>

              {/* PAYMENT SUMMARY */}

              <div
                className="
                  w-full
                  rounded-xl
                  border
                  border-white/10
                  bg-white/[0.03]
                  p-4
                  text-left
                "
              >
                <div
                  className="
                    flex
                    items-center
                    justify-between
                    gap-4
                  "
                >
                  <span className="text-xs text-white/40">
                    Paid
                  </span>

                  <strong className="text-sm">
                    {invoice.amount_crypto}{' '}
                    {invoice.currency}
                  </strong>
                </div>

                <div
                  className="
                    mt-2
                    flex
                    items-center
                    justify-between
                    gap-4
                  "
                >
                  <span className="text-xs text-white/40">
                    USD value
                  </span>

                  <strong className="text-sm">
                    $
                    {invoice.amount_usd.toFixed(
                      2,
                    )}
                  </strong>
                </div>

                <div
                  className="
                    mt-2
                    flex
                    items-center
                    justify-between
                    gap-4
                  "
                >
                  <span className="text-xs text-white/40">
                    Network
                  </span>

                  <strong className="text-sm uppercase">
                    {invoice.network}
                  </strong>
                </div>
              </div>

              {/* TRANSACTION */}

              {merchantResult
                ?.transaction?.hash && (
                  <div
                    className="
                    w-full
                    rounded-xl
                    border
                    border-white/10
                    bg-white/[0.03]
                    p-4
                    text-left
                  "
                  >
                    <div className="text-xs text-white/40">
                      Transaction
                    </div>

                    <div className="mt-1 break-all font-mono text-xs text-white/70">
                      {
                        merchantResult
                          .transaction
                          .hash
                      }
                    </div>
                  </div>
                )}

              {/* DONE */}

              <button
                onClick={
                  handleSuccessDone
                }
                disabled={
                  successSentRef.current
                }
                className="
                  rounded-xl
                  bg-white
                  px-6
                  py-3
                  text-sm
                  font-bold
                  text-black
                  transition
                  hover:bg-white/90
                  disabled:cursor-not-allowed
                  disabled:opacity-50
                "
              >
                Done
              </button>

              <p className="text-[10px] text-white/30">
                Your merchant has received
                the confirmed payment result.
              </p>

            </div>
          </Page>
        </div>
      </>
    );
  }

  // ==========================================================
  // PROCESSING
  // ==========================================================

  if (step === 'processing') {
    return (
      <>
        <style>{`
          @keyframes kipayProcessing {
            0% {
              transform: rotate(0deg);
            }
            100% {
              transform: rotate(360deg);
            }
          }

          .kipay-processing-ring {
            animation:
              kipayProcessing
              1s
              linear
              infinite;
          }
        `}</style>

        <Page>
          <Loader2
            className="
              kipay-processing-ring
              h-12
              w-12
              animate-spin
              text-indigo-400
            "
          />

          <h2 className="text-xl font-bold">
            Processing Payment
          </h2>

          <p className="text-sm text-white/50">
            {processingStatus}
          </p>

          <p className="text-xs text-white/30">
            Please do not close this window.
          </p>
        </Page>
      </>
    );
  }

  // ==========================================================
  // NO INVOICE
  // ==========================================================

  if (!invoice) {
    return (
      <Page>
        <Loader2
          className="
            h-8
            w-8
            animate-spin
          "
        />

        <p className="text-sm text-white/50">
          Loading invoice...
        </p>
      </Page>
    );
  }

  // ==========================================================
  // MAIN PAYMENT UI
  // ==========================================================

  return (
    <div
      className="
        min-h-screen
        bg-[#08090d]
        p-4
        text-white
      "
    >
      <div
        className="
          mx-auto
          w-full
          max-w-[420px]
        "
      >

        {/* HEADER */}

        <div
          className="
            mb-6
            flex
            items-center
            justify-between
          "
        >
          <div
            className="
              flex
              items-center
              gap-3
            "
          >
            <div
              className="
                flex
                h-10
                w-10
                items-center
                justify-center
                rounded-xl
                bg-indigo-500
                font-black
              "
            >
              K
            </div>

            <div>
              <div
                className="
                  text-sm
                  font-bold
                "
              >
                Kipay Checkout
              </div>

              <div
                className="
                  text-[11px]
                  text-white/40
                "
              >
                Secure crypto payment
              </div>
            </div>
          </div>

          <ShieldCheck
            className="
              h-5
              w-5
              text-green-400
            "
          />
        </div>

        {/* AMOUNT */}

        <div
          className="
            mb-4
            rounded-2xl
            border
            border-white/10
            bg-white/[0.03]
            p-6
            text-center
          "
        >
          <div
            className="
              text-xs
              uppercase
              tracking-wider
              text-white/40
            "
          >
            Amount to pay
          </div>

          <div
            className="
              mt-2
              text-4xl
              font-black
            "
          >
            {invoice.amount_crypto}
          </div>

          <div
            className="
              mt-1
              text-sm
              font-bold
              text-indigo-400
            "
          >
            {invoice.currency}
          </div>

          <div
            className="
              mt-2
              text-xs
              text-white/40
            "
          >
            ≈ $
            {invoice.amount_usd.toFixed(
              2,
            )}{' '}
            USD
          </div>
        </div>

        {/* TIMER */}

        <div
          className="
            mb-4
            flex
            items-center
            justify-between
            rounded-xl
            border
            border-amber-500/20
            bg-amber-500/5
            px-4
            py-3
          "
        >
          <div
            className="
              flex
              items-center
              gap-2
              text-xs
              text-white/60
            "
          >
            <Clock
              className="
                h-4
                w-4
                text-amber-400
              "
            />

            Invoice expires in
          </div>

          <strong
            className="
              font-mono
              text-amber-400
            "
          >
            {Math.floor(
              timeLeft / 60,
            )
              .toString()
              .padStart(2, '0')}
            :
            {(timeLeft % 60)
              .toString()
              .padStart(2, '0')}
          </strong>
        </div>

        {/* QR */}

        <div
          className="
            rounded-2xl
            border
            border-white/10
            bg-white/[0.03]
            p-5
          "
        >
          <div
            className="
              mb-4
              text-center
            "
          >
            <div className="text-sm font-bold">
              Scan to pay
            </div>

            <div
              className="
                mt-1
                text-xs
                text-white/40
              "
            >
              Send exactly the amount below
            </div>
          </div>

          <div
            className="
              flex
              justify-center
              rounded-xl
              bg-white
              p-4
            "
          >
            <QRCodeSVG
              value={
                invoice.qr_code_data ||
                invoice.deposit_address
              }
              size={210}
            />
          </div>
        </div>

        {/* ADDRESS */}

        <div
          className="
            mt-4
            rounded-2xl
            border
            border-white/10
            bg-white/[0.03]
            p-4
          "
        >
          <div
            className="
              mb-2
              text-xs
              text-white/40
            "
          >
            Deposit address
          </div>

          <div
            className="
              flex
              items-center
              gap-2
            "
          >
            <div
              className="
                flex-1
                break-all
                font-mono
                text-xs
                text-white/70
              "
            >
              {
                invoice.deposit_address
              }
            </div>

            <button
              onClick={
                copyAddress
              }
              className="
                shrink-0
                rounded-lg
                bg-white/10
                p-2
              "
            >
              {copied ? (
                <Check
                  className="
                    h-4
                    w-4
                    text-green-400
                  "
                />
              ) : (
                <Copy className="h-4 w-4" />
              )}
            </button>
          </div>
        </div>

        {/* NETWORK */}

        <div
          className="
            mt-4
            flex
            justify-between
            rounded-xl
            border
            border-white/10
            px-4
            py-3
            text-xs
          "
        >
          <span className="text-white/40">
            Network
          </span>

          <strong className="uppercase">
            {invoice.network}
          </strong>
        </div>

        {/* PAY */}

        <button
          onClick={
            handlePay
          }
          disabled={
            timeLeft <= 0 ||
            paymentInProgressRef.current
          }
          className="
            mt-5
            flex
            w-full
            items-center
            justify-center
            gap-2
            rounded-xl
            bg-indigo-500
            py-4
            font-bold
            transition
            hover:bg-indigo-400
            disabled:cursor-not-allowed
            disabled:opacity-50
          "
        >
          <Wallet
            className="
              h-5
              w-5
            "
          />

          Pay with{' '}
          {invoice.network ===
            'solana'
            ? 'Phantom'
            : 'MetaMask'}
        </button>

        {/* CLOSE */}

        <button
          onClick={
            handleDismiss
          }
          className="
            mt-3
            w-full
            py-2
            text-xs
            text-white/40
            hover:text-white
          "
        >
          Cancel
        </button>

        {/* SECURITY */}

        <div
          className="
            mt-5
            flex
            justify-center
            gap-2
            text-[10px]
            text-white/30
          "
        >
          <ShieldCheck
            className="
              h-3
              w-3
            "
          />

          Non-custodial • Secured by Kipay.xyz
        </div>
      </div>
    </div>
  );
}

// ============================================================
// PAGE WRAPPER
// ============================================================

function Page({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div
      className="
        flex
        min-h-screen
        items-center
        justify-center
        bg-[#08090d]
        p-6
        text-white
      "
    >
      <div
        className="
          flex
          w-full
          max-w-md
          flex-col
          items-center
          gap-4
          text-center
        "
      >
        {children}
      </div>
    </div>
  );
}
