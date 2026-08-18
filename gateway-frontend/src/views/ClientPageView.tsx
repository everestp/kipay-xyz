import { useEffect, useMemo, useRef, useState } from 'react';
import { useParams } from 'react-router-dom';

import {
  ShieldCheck,
  Copy,
  Check,
  Coins,
  ExternalLink,
  ArrowRight,
  Loader2,
  AlertCircle,
  Sparkles,
  CheckCircle2,
  Clock,
  Wallet,
} from 'lucide-react';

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

import { QRCodeSVG } from 'qrcode.react';

import { invoicesApi } from '@/api/invoice';
import { paymentLinksApi } from '@/api/paymentLinks';

// ============================================================
// TYPES
// ============================================================

type InvoiceStatus = 'PENDING' | 'DETECTED' | 'CONFIRMED' | 'EXPIRED' | 'FAILED';

type SupportedCurrency = 'USDT' | 'USDC' | 'POL' | 'ETH' | 'SOL';

type SupportedNetwork = 'polygon' | 'solana' | 'ethereum';

interface PaymentLinkData {
  id: string;
  merchant_id: string;
  title: string;
  description: string;
  image_url: string;
  pricing_type: 'FIXED' | 'CUSTOM';
  amount_usd: number;
  min_amount_usd?: number;
  primary_currency?: string;
  supported_currencies: SupportedCurrency[];
  supported_networks: SupportedNetwork[];
  success_message: string;
  redirect_url: string;
  continue_button_text: string;
  is_active: boolean;
  color: string;
  created_at: string;
}

interface LinkInvoice {
  invoice_id: string;
  merchant_id: string;
  amount_usd: number;
  currency: SupportedCurrency;
  network: SupportedNetwork;
  amount_crypto: number;
  status: InvoiceStatus;
  deposit_address: string;
  qr_code_data: string;
  expires_at: string;
  token_address?: string;
  token_decimals?: number;
  solana_cluster?: 'devnet' | 'mainnet-beta';
}

interface SettlementPayload {
  invoice_id: string;
  tx_hash: string;
  network: SupportedNetwork;
  amount_paid: number;
  currency: SupportedCurrency;
  sender_address: string;
  receiver_address: string;
  block_number: number;
}

interface OnChainResult {
  txHash: string;
  senderAddress: string;
  receiverAddress: string;
  blockNumber: number;
}

// ============================================================
// CONSTANTS
// ============================================================
const SOLANA_DEVNET_RPC =
  'https://devnet.helius-rpc.com/?api-key=bbb113c7-30a5-4ffc-8325-70b6efa6115e';

const SOLANA_MAINNET_RPC =
  'https://devnet.helius-rpc.com/?api-key=bbb113c7-30a5-4ffc-8325-70b6efa6115e';

const SOLANA_TOKEN_PROGRAM_ID = new PublicKey(
  'TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA',
);

const SOLANA_ASSOCIATED_TOKEN_PROGRAM_ID = new PublicKey(
  'ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL',
);

const ERC20_ABI = [
  'function transfer(address to, uint256 amount) returns (bool)',
  'function decimals() view returns (uint8)',
];

/*
 * Sepolia testnet token addresses (common public faucets / test tokens)
 * You can replace these later with your own test tokens.
 */
const TOKEN_ADDRESSES: Record<SupportedNetwork, Partial<Record<SupportedCurrency, string>>> = {
  ethereum: {
    // Sepolia USDC (Circle test) - optional
    USDC: '0x1c7D4B196Cb0C7B01d743Fbc6116a902379C7238',
    // Sepolia USDT - optional
    USDT: '0xaA8E23Fb1079EA71e0a56F48a2aA51851D8433D0',
  },
  polygon: {
    USDC: '0x2791Bca1f2de4661ED88A30C99A7a9449Aa84174',
    USDT: '0xc2132D05D31c914a87C6611C10748AEb04B58e8F',
  },
  solana: {},
};

// Ethereum now points to Sepolia
const EVM_CHAIN_IDS: Record<'ethereum' | 'polygon', string> = {
  ethereum: '0xaa36a7', // Sepolia
  polygon: '0x89',
};


// ============================================================
// HELPERS
// ============================================================

function getSolanaConnection(invoice?: LinkInvoice | null) {
  const cluster = invoice?.solana_cluster || 'devnet';
  return new Connection(
    cluster === 'mainnet-beta' ? SOLANA_MAINNET_RPC : SOLANA_DEVNET_RPC,
    'confirmed',
  );
}

function decimalToBigInt(value: number | string, decimals: number): bigint {
  const text = String(value).trim();

  if (!text) throw new Error('Invalid token amount.');
  if (text.startsWith('-')) throw new Error('Token amount cannot be negative.');

  const parts = text.split('.');
  const whole = parts[0] || '0';
  const fraction = parts[1] || '';

  if (parts.length > 2) throw new Error('Invalid decimal token amount.');
  if (!/^\d+$/.test(whole)) throw new Error('Invalid token amount.');
  if (fraction && !/^\d+$/.test(fraction)) throw new Error('Invalid token amount.');
  if (fraction.length > decimals) {
    throw new Error(`Amount has more than ${decimals} decimal places.`);
  }

  const normalizedFraction = fraction.padEnd(decimals, '0');
  const wholePart = BigInt(whole) * 10n ** BigInt(decimals);
  const fractionPart = BigInt(normalizedFraction || '0');

  return wholePart + fractionPart;
}

function encodeUint64LE(value: bigint): Uint8Array {
  if (value < 0n || value > 18446744073709551615n) {
    throw new Error('uint64 value out of range.');
  }

  const bytes = new Uint8Array(8);
  let remaining = value;

  for (let i = 0; i < 8; i += 1) {
    bytes[i] = Number(remaining & 255n);
    remaining >>= 8n;
  }

  return bytes;
}

function getAssociatedTokenAddress(owner: PublicKey, mint: PublicKey): PublicKey {
  const [address] = PublicKey.findProgramAddressSync(
    [owner.toBuffer(), SOLANA_TOKEN_PROGRAM_ID.toBuffer(), mint.toBuffer()],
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
    programId: SOLANA_ASSOCIATED_TOKEN_PROGRAM_ID,
    keys: [
      { pubkey: payer, isSigner: true, isWritable: true },
      { pubkey: associatedTokenAccount, isSigner: false, isWritable: true },
      { pubkey: owner, isSigner: false, isWritable: false },
      { pubkey: mint, isSigner: false, isWritable: false },
      { pubkey: SystemProgram.programId, isSigner: false, isWritable: false },
      { pubkey: SOLANA_TOKEN_PROGRAM_ID, isSigner: false, isWritable: false },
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
  const data = new Uint8Array(10);
  data[0] = 12;
  data.set(encodeUint64LE(amount), 1);
  data[9] = decimals;

  return new TransactionInstruction({
    programId: SOLANA_TOKEN_PROGRAM_ID,
    keys: [
      { pubkey: source, isSigner: false, isWritable: true },
      { pubkey: mint, isSigner: false, isWritable: false },
      { pubkey: destination, isSigner: false, isWritable: true },
      { pubkey: owner, isSigner: true, isWritable: false },
    ],
    data,
  });
}

function extractErrorMessage(error: any, fallback: string): string {
  return error?.response?.data?.message || error?.message || fallback;
}

function detectWalletRejection(error: any): string | null {
  const code = error?.code;
  const message = String(error?.message || '').toLowerCase();

  const isRejection =
    code === 4001 ||
    code === 'ACTION_REJECTED' ||
    message.includes('user rejected') ||
    message.includes('user denied') ||
    message.includes('rejected the request') ||
    message.includes('request rejected');

  return isRejection ? 'Transaction was cancelled in your wallet.' : null;
}

// ============================================================
// COMPONENT
// ============================================================

export default function ClientLinkView() {
  const { linkId } = useParams<{ linkId: string }>();

  // PAYMENT LINK STATE
  const [linkData, setLinkData] = useState<PaymentLinkData | null>(null);
  const [isLoadingLink, setIsLoadingLink] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);

  // CHECKOUT STATE
  const [selectedCurrency, setSelectedCurrency] = useState<SupportedCurrency>('USDC');
  const [selectedNetwork, setSelectedNetwork] = useState<SupportedNetwork>('solana');
  const [customAmount, setCustomAmount] = useState('10');

  // INVOICE STATE
  const [activeInvoice, setActiveInvoice] = useState<LinkInvoice | null>(null);
  const [isGeneratingInvoice, setIsGeneratingInvoice] = useState(false);
  const [invoiceTimeLeft, setInvoiceTimeLeft] = useState(0);

  // PAYMENT STATE
  const [paymentStep, setPaymentStep] = useState<
    'checkout' | 'invoice' | 'processing' | 'success' | 'error'
  >('checkout');

  const [isProcessingPayment, setIsProcessingPayment] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [settlementResponse, setSettlementResponse] = useState<any | null>(null);
  const [processingStatus, setProcessingStatus] = useState('Confirming transaction...');

  // UI STATE
  const [copied, setCopied] = useState(false);

  // ==========================================================
  // GUARDS
  // ==========================================================

  const paymentInProgressRef = useRef(false);
  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  // ==========================================================
  // LOAD PAYMENT LINK
  // ==========================================================

  useEffect(() => {
    if (!linkId) {
      setFetchError('Payment link ID is missing.');
      setIsLoadingLink(false);
      return;
    }

    let cancelled = false;

    async function loadPaymentLink() {
      try {
        setIsLoadingLink(true);
        setFetchError(null);

        const response = await paymentLinksApi.getPaymentLinkById(linkId);

        if (cancelled) return;

        if (!response?.success || !response?.data) {
          throw new Error(response?.message || 'Payment link not found.');
        }

        const data = response.data as PaymentLinkData;

        if (!data.is_active) {
          throw new Error('This payment link is inactive.');
        }

        setLinkData(data);

        const firstCurrency = data.supported_currencies?.[0];
        const firstNetwork = data.supported_networks?.[0];

        if (firstCurrency) setSelectedCurrency(firstCurrency);
        if (firstNetwork) setSelectedNetwork(firstNetwork);

        if (data.min_amount_usd !== undefined) {
          setCustomAmount(String(data.min_amount_usd));
        }
      } catch (error: any) {
        if (cancelled) return;
        console.error('Failed to load payment link:', error);
        setFetchError(extractErrorMessage(error, 'Failed to load payment link.'));
      } finally {
        if (!cancelled) setIsLoadingLink(false);
      }
    }

    loadPaymentLink();

    return () => {
      cancelled = true;
    };
  }, [linkId]);

  // ==========================================================
  // ACTIVE AMOUNT
  // ==========================================================

  const activeAmount = useMemo(() => {
    if (!linkData) return 0;
    if (linkData.pricing_type === 'FIXED') {
      return Number(linkData.amount_usd);
    }
    return Number(customAmount) || 0;
  }, [linkData, customAmount]);

  // ==========================================================
  // INVOICE COUNTDOWN
  // ==========================================================

  useEffect(() => {
    if (!activeInvoice) {
      setInvoiceTimeLeft(0);
      return;
    }

    const updateTimer = () => {
      // Never expire while a payment is actively processing
      if (paymentInProgressRef.current) return;

      const expiresAt = new Date(activeInvoice.expires_at).getTime();
      const remaining = Math.max(0, Math.floor((expiresAt - Date.now()) / 1000));

      setInvoiceTimeLeft(remaining);

      if (remaining <= 0 && activeInvoice.status === 'PENDING') {
        setActiveInvoice((previous) =>
          previous ? { ...previous, status: 'EXPIRED' } : null,
        );
        setPaymentStep('error');
        setErrorMessage('This invoice has expired.');
      }
    };

    updateTimer();
    const timer = window.setInterval(updateTimer, 1000);
    return () => window.clearInterval(timer);
  }, [activeInvoice]);

  // ==========================================================
  // GENERATE INVOICE
  // ==========================================================

  const handleGenerateInvoice = async (event: React.MouseEvent) => {
    event.preventDefault();

    if (!linkData || isGeneratingInvoice) return;

    if (
      linkData.pricing_type === 'CUSTOM' &&
      activeAmount < (linkData.min_amount_usd || 1)
    ) {
      setErrorMessage(`Minimum amount is $${linkData.min_amount_usd}`);
      return;
    }

    if (!Number.isFinite(activeAmount) || activeAmount <= 0) {
      setErrorMessage('Invalid payment amount.');
      return;
    }

    setIsGeneratingInvoice(true);
    setErrorMessage(null);
    setSettlementResponse(null);

    try {
      const payload = {
        payment_link_id: linkData.id,
        amount_usd: activeAmount,
        currency: selectedCurrency,
        network: selectedNetwork,
      };

      const response = await invoicesApi.createLinkInvoice(payload);

      if (!isMountedRef.current) return;

      if (!response?.success || !response?.data) {
        throw new Error(response?.message || 'Failed to generate invoice.');
      }

      const invoice = response.data as LinkInvoice;

      if (!invoice.invoice_id) {
        throw new Error('Backend returned an invoice without invoice_id.');
      }
      if (!invoice.deposit_address) {
        throw new Error('Backend returned an invoice without deposit address.');
      }
      if (!invoice.expires_at) {
        throw new Error('Backend returned an invoice without expiration time.');
      }

      setActiveInvoice(invoice);
      setPaymentStep('invoice');
    } catch (error: any) {
      console.error('[Invoice] Error:', error);
      if (isMountedRef.current) {
        setErrorMessage(extractErrorMessage(error, 'Failed to generate invoice.'));
      }
    } finally {
      if (isMountedRef.current) {
        setIsGeneratingInvoice(false);
      }
    }
  };

  // ==========================================================
  // COPY DEPOSIT ADDRESS
  // ==========================================================

  const handleCopyAddress = async () => {
    if (!activeInvoice) return;

    try {
      if (!navigator.clipboard) {
        throw new Error('Clipboard API is unavailable.');
      }

      await navigator.clipboard.writeText(activeInvoice.deposit_address);
      setCopied(true);

      window.setTimeout(() => {
        if (isMountedRef.current) setCopied(false);
      }, 2000);
    } catch (error) {
      console.error('Failed to copy address:', error);
    }
  };

  // ==========================================================
  // SOLANA NATIVE SOL PAYMENT
  // ==========================================================

  const sendSolPayment = async (): Promise<OnChainResult> => {
    if (!activeInvoice) throw new Error('Invoice not available.');

    const wallet = (window as any).solana;

    if (!wallet || !wallet.isPhantom) {
      throw new Error('Phantom wallet was not detected. Please install Phantom.');
    }

    await wallet.connect();

    if (!wallet.publicKey) {
      throw new Error('Unable to connect Phantom wallet. It may be disconnected.');
    }

    const sender = wallet.publicKey as PublicKey;
    const receiver = new PublicKey(activeInvoice.deposit_address);
    const connection = getSolanaConnection(activeInvoice);
    const amount = Number(activeInvoice.amount_crypto);

    if (!Number.isFinite(amount) || amount <= 0) {
      throw new Error('Invalid SOL amount.');
    }

    const lamports = Math.round(amount * LAMPORTS_PER_SOL);

    if (lamports <= 0) {
      throw new Error('Invalid SOL amount.');
    }

    const { blockhash, lastValidBlockHeight } =
      await connection.getLatestBlockhash('confirmed');

    const transaction = new Transaction();

    transaction.add(
      SystemProgram.transfer({
        fromPubkey: sender,
        toPubkey: receiver,
        lamports,
      }),
    );

    transaction.recentBlockhash = blockhash;
    transaction.lastValidBlockHeight = lastValidBlockHeight;
    transaction.feePayer = sender;

    const signed = await wallet.signTransaction(transaction);

    const txHash = await connection.sendRawTransaction(signed.serialize(), {
      skipPreflight: false,
      maxRetries: 3,
    });

    const confirmation = await connection.confirmTransaction(
      { signature: txHash, blockhash, lastValidBlockHeight },
      'confirmed',
    );

    if (confirmation.value.err) {
      throw new Error('Solana transaction failed.');
    }

    // Give the network a moment before we try to read the tx again
    await new Promise((r) => setTimeout(r, 1500));

    const transactionInfo = await connection.getTransaction(txHash, {
      commitment: 'confirmed',
      maxSupportedTransactionVersion: 0,
    });

    return {
      txHash,
      senderAddress: sender.toBase58(),
      receiverAddress: receiver.toBase58(),
      blockNumber: transactionInfo?.slot ?? 0,
    };
  };

  // ==========================================================
  // SOLANA SPL TOKEN PAYMENT
  // ==========================================================

  const sendSolanaTokenPayment = async (): Promise<OnChainResult> => {
    if (!activeInvoice) throw new Error('Invoice not available.');

    const wallet = (window as any).solana;

    if (!wallet || !wallet.isPhantom) {
      throw new Error('Phantom wallet was not detected. Please install Phantom.');
    }

    await wallet.connect();

    if (!wallet.publicKey) {
      throw new Error('Unable to connect Phantom wallet. It may be disconnected.');
    }

    if (!activeInvoice.token_address) {
      throw new Error(`${activeInvoice.currency} token mint was not provided by the invoice.`);
    }

    const decimals = activeInvoice.token_decimals ?? 6;

    if (!Number.isInteger(decimals) || decimals < 0 || decimals > 18) {
      throw new Error('Invalid token decimals.');
    }

    const connection = getSolanaConnection(activeInvoice);
    const sender = wallet.publicKey as PublicKey;
    const mint = new PublicKey(activeInvoice.token_address);
    const receiverOwner = new PublicKey(activeInvoice.deposit_address);

    const sourceAta = getAssociatedTokenAddress(sender, mint);
    const destinationAta = getAssociatedTokenAddress(receiverOwner, mint);

    const sourceAccount = await connection.getAccountInfo(sourceAta, 'confirmed');

    if (!sourceAccount) {
      throw new Error(`Your wallet does not have a ${activeInvoice.currency} token account.`);
    }

    const rawAmount = decimalToBigInt(activeInvoice.amount_crypto, decimals);

    if (rawAmount <= 0n) {
      throw new Error('Invalid token amount.');
    }

    const { blockhash, lastValidBlockHeight } =
      await connection.getLatestBlockhash('confirmed');

    const transaction = new Transaction();

    const destinationAccount = await connection.getAccountInfo(destinationAta, 'confirmed');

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

    transaction.recentBlockhash = blockhash;
    transaction.lastValidBlockHeight = lastValidBlockHeight;
    transaction.feePayer = sender;

    const signed = await wallet.signTransaction(transaction);

    const txHash = await connection.sendRawTransaction(signed.serialize(), {
      skipPreflight: false,
      maxRetries: 3,
    });

    const confirmation = await connection.confirmTransaction(
      { signature: txHash, blockhash, lastValidBlockHeight },
      'confirmed',
    );

    if (confirmation.value.err) {
      throw new Error('Solana token transaction failed.');
    }

    await new Promise((r) => setTimeout(r, 1500));

    const transactionInfo = await connection.getTransaction(txHash, {
      commitment: 'confirmed',
      maxSupportedTransactionVersion: 0,
    });

    return {
      txHash,
      senderAddress: sender.toBase58(),
      receiverAddress: receiverOwner.toBase58(),
      blockNumber: transactionInfo?.slot ?? 0,
    };
  };

  const ensureEvmNetwork = async (ethereum: any, network: 'ethereum' | 'polygon') => {
    const expectedChainId = EVM_CHAIN_IDS[network];
    const currentChainId = await ethereum.request({ method: 'eth_chainId' });

    if (String(currentChainId).toLowerCase() === expectedChainId.toLowerCase()) {
      return;
    }

    try {
      await ethereum.request({
        method: 'wallet_switchEthereumChain',
        params: [{ chainId: expectedChainId }],
      });
    } catch (error: any) {
      // Chain not added yet → add it
      if (error?.code === 4902) {
        if (network === 'ethereum') {
          // Add Sepolia
          await ethereum.request({
            method: 'wallet_addEthereumChain',
            params: [
              {
                chainId: '0xaa36a7',
                chainName: 'Sepolia',
                nativeCurrency: {
                  name: 'Sepolia ETH',
                  symbol: 'ETH',
                  decimals: 18,
                },
                rpcUrls: ['https://rpc.sepolia.org'],
                blockExplorerUrls: ['https://sepolia.etherscan.io'],
              },
            ],
          });
        } else if (network === 'polygon') {
          await ethereum.request({
            method: 'wallet_addEthereumChain',
            params: [
              {
                chainId: '0x89',
                chainName: 'Polygon Mainnet',
                nativeCurrency: { name: 'POL', symbol: 'POL', decimals: 18 },
                rpcUrls: ['https://polygon-rpc.com'],
                blockExplorerUrls: ['https://polygonscan.com'],
              },
            ],
          });
        }
        return;
      }
      throw error;
    }
  };
  // ==========================================================
  // EVM NATIVE PAYMENT
  // ==========================================================

  const sendEvmNativePayment = async (): Promise<OnChainResult> => {
    if (!activeInvoice) throw new Error('Invoice not available.');

    const ethereum = (window as any).ethereum;

    if (!ethereum) {
      throw new Error('MetaMask or another EVM wallet was not detected.');
    }

    if (activeInvoice.network !== 'ethereum' && activeInvoice.network !== 'polygon') {
      throw new Error('Invalid EVM network.');
    }

    await ensureEvmNetwork(ethereum, activeInvoice.network);

    const provider = new BrowserProvider(ethereum);
    await provider.send('eth_requestAccounts', []);

    const signer = await provider.getSigner();
    const senderAddress = await signer.getAddress();
    const receiverAddress = activeInvoice.deposit_address;
    const amount = String(activeInvoice.amount_crypto);

    if (!Number.isFinite(Number(amount)) || Number(amount) <= 0) {
      throw new Error('Invalid payment amount.');
    }

    const tx = await signer.sendTransaction({
      to: receiverAddress,
      value: parseEther(amount),
    });

    const receipt = await tx.wait();

    if (!receipt) {
      throw new Error('Transaction receipt was not returned.');
    }

    if (receipt.status !== 1) {
      throw new Error('EVM transaction failed.');
    }

    return {
      txHash: tx.hash,
      senderAddress,
      receiverAddress,
      blockNumber: Number(receipt.blockNumber),
    };
  };

  // ==========================================================
  // EVM ERC20 PAYMENT
  // ==========================================================

  const sendEvmTokenPayment = async (): Promise<OnChainResult> => {
    if (!activeInvoice) throw new Error('Invoice not available.');

    const ethereum = (window as any).ethereum;

    if (!ethereum) {
      throw new Error('MetaMask or another EVM wallet was not detected.');
    }

    if (activeInvoice.network !== 'ethereum' && activeInvoice.network !== 'polygon') {
      throw new Error('Invalid EVM network.');
    }

    await ensureEvmNetwork(ethereum, activeInvoice.network);

    const tokenAddress =
      activeInvoice.token_address ||
      TOKEN_ADDRESSES[activeInvoice.network]?.[activeInvoice.currency];

    if (!tokenAddress) {
      throw new Error(
        `${activeInvoice.currency} token contract is not configured for ${activeInvoice.network}.`,
      );
    }

    const provider = new BrowserProvider(ethereum);
    await provider.send('eth_requestAccounts', []);

    const signer = await provider.getSigner();
    const senderAddress = await signer.getAddress();
    const receiverAddress = activeInvoice.deposit_address;

    const tokenContract = new Contract(tokenAddress, ERC20_ABI, signer);

    const decimals =
      activeInvoice.token_decimals ?? Number(await tokenContract.decimals());

    if (!Number.isInteger(decimals) || decimals < 0 || decimals > 36) {
      throw new Error('Invalid token decimals.');
    }

    const amount = parseUnits(String(activeInvoice.amount_crypto), decimals);

    if (amount <= 0n) {
      throw new Error('Invalid token amount.');
    }

    const tx = await tokenContract.transfer(receiverAddress, amount);
    const receipt = await tx.wait();

    if (!receipt) {
      throw new Error('Token transaction receipt was not returned.');
    }

    if (receipt.status !== 1) {
      throw new Error('Token transaction failed.');
    }

    return {
      txHash: tx.hash,
      senderAddress,
      receiverAddress,
      blockNumber: Number(receipt.blockNumber),
    };
  };

  // ==========================================================
  // EXECUTE PAYMENT (hardened – no refresh loops)
  // ==========================================================

  const handlePay = async () => {
    if (paymentInProgressRef.current) return;
    if (!activeInvoice || !linkData) return;

    if (invoiceTimeLeft <= 0) {
      setErrorMessage('This invoice has expired.');
      setPaymentStep('error');
      return;
    }

    const currency = activeInvoice.currency;
    const network = activeInvoice.network;

    paymentInProgressRef.current = true;
    setIsProcessingPayment(true);
    setPaymentStep('processing');
    setErrorMessage(null);
    setSettlementResponse(null);
    setProcessingStatus('Confirming transaction...');

    try {
      let result: OnChainResult;

      if (network === 'solana') {
        result = currency === 'SOL' ? await sendSolPayment() : await sendSolanaTokenPayment();
      } else {
        const isNative = currency === 'ETH' || currency === 'POL';
        result = isNative ? await sendEvmNativePayment() : await sendEvmTokenPayment();
      }

      if (!isMountedRef.current) return;

      setProcessingStatus('Verifying payment...');

      const settlementPayload: SettlementPayload = {
        invoice_id: activeInvoice.invoice_id,
        tx_hash: result.txHash,
        network,
        amount_paid: activeInvoice.amount_crypto,
        currency,
        sender_address: result.senderAddress,
        receiver_address: result.receiverAddress,
        block_number: result.blockNumber,
      };

      // Robust settlement with retries (fixes TX_NOT_FOUND race)
      let verifyResponse: any = null;
      let lastError: any = null;

      for (let attempt = 1; attempt <= 8; attempt++) {
        if (!isMountedRef.current) return;

        try {
          // small progressive delay
          if (attempt > 1) {
            const delay = Math.min(1200 * attempt, 5000);
            await new Promise((r) => setTimeout(r, delay));
          } else {
            await new Promise((r) => setTimeout(r, 2500));
          }

          verifyResponse = await paymentLinksApi.verifyLinkInvoicePayment(settlementPayload);

          if (verifyResponse?.success) {
            break;
          }

          lastError = new Error(verifyResponse?.message || 'Backend payment verification failed.');
        } catch (err: any) {
          lastError = err;
          // continue retrying
        }
      }

      if (!isMountedRef.current) return;

      if (!verifyResponse?.success) {
        throw lastError || new Error('Payment verification failed after multiple attempts.');
      }

      setSettlementResponse(verifyResponse);

      setActiveInvoice((previous) =>
        previous ? { ...previous, status: 'CONFIRMED' } : previous,
      );

      setPaymentStep('success');
    } catch (error: any) {
      console.error('[Payment]', error);

      if (!isMountedRef.current) return;

      const rejectionMessage = detectWalletRejection(error);
      const message = rejectionMessage || extractErrorMessage(error, 'Payment failed.');

      setErrorMessage(message);
      setPaymentStep('error');
    } finally {
      paymentInProgressRef.current = false;
      if (isMountedRef.current) {
        setIsProcessingPayment(false);
      }
    }
  };

  // ==========================================================
  // BACK FROM INVOICE
  // ==========================================================

  const handleBackToCheckout = () => {
    if (isProcessingPayment) return;

    setErrorMessage(null);
    setSettlementResponse(null);

    if (activeInvoice && activeInvoice.status !== 'EXPIRED' && invoiceTimeLeft > 0) {
      setPaymentStep('checkout');
    } else {
      setActiveInvoice(null);
      setPaymentStep('checkout');
    }
  };

  // ==========================================================
  // FORMAT TIMER
  // ==========================================================

  const formatTime = (seconds: number) => {
    const minutes = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  // ==========================================================
  // LOADING
  // ==========================================================

  if (isLoadingLink) {
    return (
      <div
        className="min-h-screen flex items-center justify-center p-6"
        style={{ background: 'var(--bg-primary)' }}
      >
        <div
          className="w-full max-w-md rounded-3xl border p-10 text-center space-y-5"
          style={{ background: 'var(--bg-secondary)', borderColor: 'var(--border-color)' }}
        >
          <Loader2 className="w-10 h-10 mx-auto animate-spin text-brand-500" />

          <div>
            <h2 className="text-lg font-black" style={{ color: 'var(--text-primary)' }}>
              Loading Payment Link
            </h2>

            <p className="text-sm mt-1" style={{ color: 'var(--text-muted)' }}>
              Preparing secure checkout...
            </p>
          </div>
        </div>
      </div>
    );
  }

  // ==========================================================
  // ERROR
  // ==========================================================

  if (fetchError || !linkData) {
    return (
      <div
        className="min-h-screen flex items-center justify-center p-6"
        style={{ background: 'var(--bg-primary)' }}
      >
        <div
          className="max-w-md w-full rounded-3xl border p-8 text-center space-y-4"
          style={{ background: 'var(--bg-secondary)', borderColor: 'var(--border-color)' }}
        >
          <AlertCircle className="w-12 h-12 mx-auto text-rose-500" />

          <h2 className="text-xl font-black" style={{ color: 'var(--text-primary)' }}>
            Payment Link Unavailable
          </h2>

          <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
            {fetchError || 'Payment link not found.'}
          </p>
        </div>
      </div>
    );
  }

  // ==========================================================
  // MAIN
  // ==========================================================

  return (
    <div
      className="min-h-screen flex items-center justify-center p-4 md:p-8"
      style={{ background: 'var(--bg-primary)' }}
    >
      <div
        className="w-full max-w-5xl rounded-3xl border overflow-hidden shadow-2xl flex flex-col lg:flex-row"
        style={{ background: 'var(--bg-secondary)', borderColor: 'var(--border-color)' }}
      >
        {/* IMAGE */}
        {linkData.image_url && (
          <div className="relative lg:w-1/2 min-h-[260px] lg:min-h-[620px]">
            <img
              src={linkData.image_url}
              alt={linkData.title}
              className="absolute inset-0 w-full h-full object-cover"
            />

            <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-transparent" />

            <div className="absolute top-5 left-5 right-5 flex justify-between">
              <span className="text-xs text-white px-3 py-1.5 rounded-full bg-black/50 backdrop-blur">
                🔒 Secure Checkout
              </span>

              <span className="text-xs text-white px-3 py-1.5 rounded-full bg-black/50 backdrop-blur flex items-center gap-1">
                <ShieldCheck className="w-4 h-4" />
                Verified
              </span>
            </div>

            <div className="absolute bottom-7 left-7 right-7 text-white space-y-3">
              <div className="inline-flex items-center gap-2 text-xs font-bold px-3 py-1 rounded-full bg-white/10 backdrop-blur">
                <Sparkles className="w-4 h-4" />
                Crypto Payment
              </div>

              <h1 className="text-3xl font-black">{linkData.title}</h1>
              <p className="text-sm text-white/80">{linkData.description}</p>
            </div>
          </div>
        )}

        {/* CHECKOUT */}
        <div className="flex-1 p-6 sm:p-8 lg:p-10">
          {/* CHECKOUT STEP */}
          {paymentStep === 'checkout' && (
            <div className="space-y-6">
              {/* Amount */}
              <div
                className="rounded-2xl border p-5"
                style={{ background: 'var(--bg-primary)', borderColor: 'var(--border-color)' }}
              >
                <p className="text-xs uppercase font-bold" style={{ color: 'var(--text-muted)' }}>
                  Amount
                </p>

                {linkData.pricing_type === 'FIXED' ? (
                  <div className="text-4xl font-black mt-2" style={{ color: linkData.color }}>
                    ${activeAmount.toFixed(2)}
                  </div>
                ) : (
                  <input
                    type="number"
                    min={linkData.min_amount_usd || 1}
                    value={customAmount}
                    onChange={(event) => setCustomAmount(event.target.value)}
                    className="mt-2 w-full text-3xl font-black rounded-xl border p-3 bg-transparent outline-none"
                    style={{ color: 'var(--text-primary)', borderColor: 'var(--border-color)' }}
                  />
                )}
              </div>

              {/* Currency */}
              <div>
                <div className="flex items-center gap-2 mb-3">
                  <Coins className="w-4 h-4" />
                  <span className="text-xs font-bold uppercase">Select Currency</span>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  {linkData.supported_currencies.map((currency) => {
                    const selected = currency === selectedCurrency;

                    return (
                      <button
                        key={currency}
                        type="button"
                        onClick={() => setSelectedCurrency(currency)}
                        className="py-3 rounded-xl border text-sm font-bold"
                        style={{
                          backgroundColor: selected ? `${linkData.color}20` : 'var(--bg-primary)',
                          borderColor: selected ? linkData.color : 'var(--border-color)',
                          color: selected ? linkData.color : 'var(--text-secondary)',
                        }}
                      >
                        {currency}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Network */}
              <div>
                <span className="text-xs font-bold uppercase">Select Network</span>

                <div className="grid grid-cols-2 gap-2 mt-3">
                  {linkData.supported_networks.map((network) => {
                    const selected = network === selectedNetwork;

                    return (
                      <button
                        key={network}
                        type="button"
                        onClick={() => setSelectedNetwork(network)}
                        className="py-3 rounded-xl border text-sm font-bold capitalize"
                        style={{
                          backgroundColor: selected ? `${linkData.color}20` : 'var(--bg-primary)',
                          borderColor: selected ? linkData.color : 'var(--border-color)',
                          color: selected ? linkData.color : 'var(--text-secondary)',
                        }}
                      >
                        {network}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Error */}
              {errorMessage && (
                <div className="rounded-xl bg-rose-500/10 border border-rose-500/20 p-3 text-sm text-rose-500">
                  {errorMessage}
                </div>
              )}

              {/* Generate */}
              <button
                type="button"
                onClick={handleGenerateInvoice}
                disabled={isGeneratingInvoice}
                className="w-full py-4 rounded-xl text-white font-black flex items-center justify-center gap-2 disabled:opacity-50"
                style={{ backgroundColor: linkData.color }}
              >
                {isGeneratingInvoice ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    Generating Invoice...
                  </>
                ) : (
                  <>
                    {linkData.continue_button_text || 'Pay Now'}
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </div>
          )}

          {/* INVOICE */}
          {paymentStep === 'invoice' && activeInvoice && (
            <div className="space-y-5 text-center">
              {/* Timer */}
              <div className="flex justify-between items-center">
                <div className="text-left">
                  <p className="text-xs font-bold uppercase">Invoice</p>
                  <p className="text-xs font-mono mt-1">{activeInvoice.invoice_id}</p>
                </div>

                <div className="flex items-center gap-2 text-amber-500 font-bold">
                  <Clock className="w-4 h-4" />
                  {formatTime(invoiceTimeLeft)}
                </div>
              </div>

              {/* QR */}
              <div className="inline-block bg-white p-5 rounded-2xl shadow-xl">
                <QRCodeSVG
                  value={activeInvoice.qr_code_data || activeInvoice.deposit_address}
                  size={220}
                  level="M"
                />
              </div>

              {/* Amount */}
              <div
                className="rounded-2xl border p-4 text-left space-y-3"
                style={{ background: 'var(--bg-primary)', borderColor: 'var(--border-color)' }}
              >
                <div className="flex justify-between">
                  <span className="text-xs">Amount</span>
                  <strong>
                    {activeInvoice.amount_crypto} {activeInvoice.currency}
                  </strong>
                </div>

                <div className="flex justify-between">
                  <span className="text-xs">Network</span>
                  <strong className="uppercase">{activeInvoice.network}</strong>
                </div>

                <div
                  className="flex items-center gap-2 rounded-xl border p-2"
                  style={{ borderColor: 'var(--border-color)' }}
                >
                  <span className="text-xs font-mono truncate flex-1">
                    {activeInvoice.deposit_address}
                  </span>

                  <button type="button" onClick={handleCopyAddress}>
                    {copied ? (
                      <Check className="w-4 h-4 text-emerald-500" />
                    ) : (
                      <Copy className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              {/* Wallet button */}
              <button
                type="button"
                onClick={handlePay}
                disabled={isProcessingPayment || invoiceTimeLeft <= 0}
                className="w-full py-4 rounded-xl text-white font-black flex items-center justify-center gap-2 disabled:opacity-50"
                style={{ backgroundColor: linkData.color }}
              >
                {isProcessingPayment ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    Processing...
                  </>
                ) : (
                  <>
                    <Wallet className="w-5 h-5" />
                    Pay with {activeInvoice.network === 'solana' ? 'Phantom' : 'MetaMask'}
                  </>
                )}
              </button>

              <button
                type="button"
                disabled={isProcessingPayment}
                onClick={handleBackToCheckout}
                className="text-xs underline disabled:opacity-50"
              >
                Back
              </button>
            </div>
          )}

          {/* PROCESSING */}
          {paymentStep === 'processing' && (
            <div className="py-16 text-center space-y-5">
              <Loader2 className="w-14 h-14 mx-auto animate-spin text-brand-500" />

              <div>
                <h2 className="text-xl font-black">Processing Payment</h2>
                <p className="text-sm mt-2 text-muted-foreground">
                  {processingStatus}
                </p>
                <p className="text-xs mt-3 text-muted-foreground">
                  Please do not close this page
                </p>
              </div>
            </div>
          )}

          {/* ERROR */}
          {paymentStep === 'error' && (
            <div className="py-12 text-center space-y-5">
              <AlertCircle className="w-16 h-16 mx-auto text-rose-500" />

              <div>
                <h2 className="text-xl font-black">Payment Failed</h2>
                <p className="text-sm mt-2 text-rose-500">{errorMessage}</p>
              </div>

              <button
                type="button"
                onClick={() => {
                  setErrorMessage(null);

                  if (activeInvoice && invoiceTimeLeft > 0) {
                    setPaymentStep('invoice');
                  } else {
                    setActiveInvoice(null);
                    setPaymentStep('checkout');
                  }
                }}
                className="px-6 py-3 rounded-xl text-white font-bold"
                style={{ backgroundColor: linkData.color }}
              >
                Try Again
              </button>
            </div>
          )}

          {/* SUCCESS */}
          {paymentStep === 'success' && (
            <div className="py-12 text-center space-y-6">
              <CheckCircle2 className="w-20 h-20 mx-auto text-emerald-500" />

              <div>
                <h2 className="text-2xl font-black">Payment Successful</h2>
                <p className="text-sm mt-2 text-muted-foreground">
                  {linkData.success_message}
                </p>
              </div>

              {settlementResponse && (
                <div
                  className="rounded-2xl border p-4 text-left"
                  style={{ background: 'var(--bg-primary)', borderColor: 'var(--border-color)' }}
                >
                  <div className="flex items-center gap-2 mb-3">
                    <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                    <span className="text-sm font-bold">Payment Verified</span>
                  </div>

                  {settlementResponse?.message && (
                    <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                      {settlementResponse.message}
                    </p>
                  )}

                  {settlementResponse?.data && (
                    <div className="mt-3 text-xs space-y-2">
                      {settlementResponse?.data?.invoice_id && (
                        <div className="flex justify-between gap-3">
                          <span>Invoice</span>
                          <span className="font-mono">{settlementResponse?.data?.invoice_id}</span>
                        </div>
                      )}

                      {settlementResponse?.data?.tx_hash && (
                        <div className="space-y-1">
                          <span>Transaction</span>
                          <div className="font-mono break-all">
                            {settlementResponse?.data.tx_hash}
                          </div>
                        </div>
                      )}

                      {settlementResponse.data.status && (
                        <div className="flex justify-between gap-3">
                          <span>Status</span>
                          <span className="font-bold text-emerald-500">
                            {settlementResponse.data.status}
                          </span>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              {linkData.redirect_url && (
                <a
                  href={linkData.redirect_url}
                  className="w-full py-4 rounded-xl text-white font-black flex items-center justify-center gap-2"
                  style={{ backgroundColor: linkData.color }}
                >
                  Return to Merchant
                  <ExternalLink className="w-4 h-4" />
                </a>
              )}
            </div>
          )}

          {/* FOOTER */}
          <div
            className="mt-8 pt-5 border-t flex justify-between text-xs"
            style={{ borderColor: 'var(--border-color)', color: 'var(--text-muted)' }}
          >
            <span>
              Powered by <strong>Kipay.xyz</strong>
            </span>
            <span>🔒 Secure Payment</span>
          </div>
        </div>
      </div>
    </div>
  );
}
