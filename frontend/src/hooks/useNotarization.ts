import { useSignAndExecuteTransaction } from '@iota/dapp-kit';
import { Transaction } from '@iota/iota-sdk/transactions';
import { PACKAGE_ID, CLOCK_ID } from '../config/constants';

export function useNotarize() {
  const { mutateAsync: signAndExecute } = useSignAndExecuteTransaction();

  const notarize = async (
    docHash: string,
    docType: string,
    relatedTradeId: string,
  ) => {
    const tx = new Transaction();
    tx.moveCall({
      target: `${PACKAGE_ID}::notarization::notarize_and_transfer`,
      arguments: [
        tx.pure.string(docHash),
        tx.pure.string(docType),
        tx.pure.address(relatedTradeId),
        tx.object(CLOCK_ID),
      ],
    });
    return signAndExecute({
      transaction: tx,
      options: { showObjectChanges: true, showEvents: true },
    });
  };

  return { notarize };
}

export async function computeFileHash(file: File): Promise<string> {
  const buffer = await file.arrayBuffer();
  const hashBuffer = await crypto.subtle.digest('SHA-256', buffer);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
}
