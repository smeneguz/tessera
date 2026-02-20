import { useSignAndExecuteTransaction } from '@iota/dapp-kit';
import { Transaction } from '@iota/iota-sdk/transactions';
import { PACKAGE_ID, TRADE_REGISTRY_ID, CLOCK_ID } from '../config/constants';

export function useTradeActions() {
  const { mutateAsync: signAndExecute } = useSignAndExecuteTransaction();

  const initiateTrade = async (
    importerAddr: string,
    commodity: string,
    valueUsd: number,
    documentsHash: string,
  ) => {
    const tx = new Transaction();
    tx.moveCall({
      target: `${PACKAGE_ID}::trade_record::initiate_trade_shared`,
      arguments: [
        tx.object(TRADE_REGISTRY_ID),
        tx.pure.address(importerAddr),
        tx.pure.string(commodity),
        tx.pure.u64(valueUsd),
        tx.pure.string(documentsHash),
        tx.object(CLOCK_ID),
      ],
    });
    return signAndExecute({
      transaction: tx,
      options: { showObjectChanges: true, showEvents: true },
    });
  };

  const confirmPayment = async (tradeRecordId: string) => {
    const tx = new Transaction();
    tx.moveCall({
      target: `${PACKAGE_ID}::trade_record::confirm_payment`,
      arguments: [
        tx.object(tradeRecordId),
        tx.object(CLOCK_ID),
      ],
    });
    return signAndExecute({ transaction: tx });
  };

  const confirmDelivery = async (tradeRecordId: string) => {
    const tx = new Transaction();
    tx.moveCall({
      target: `${PACKAGE_ID}::trade_record::confirm_delivery`,
      arguments: [
        tx.object(tradeRecordId),
        tx.object(CLOCK_ID),
      ],
    });
    return signAndExecute({ transaction: tx });
  };

  const completeTrade = async (tradeRecordId: string) => {
    const tx = new Transaction();
    tx.moveCall({
      target: `${PACKAGE_ID}::trade_record::complete_trade`,
      arguments: [
        tx.object(tradeRecordId),
        tx.object(TRADE_REGISTRY_ID),
        tx.object(CLOCK_ID),
      ],
    });
    return signAndExecute({ transaction: tx });
  };

  const disputeTrade = async (tradeRecordId: string) => {
    const tx = new Transaction();
    tx.moveCall({
      target: `${PACKAGE_ID}::trade_record::dispute_trade`,
      arguments: [tx.object(tradeRecordId)],
    });
    return signAndExecute({ transaction: tx });
  };

  return { initiateTrade, confirmPayment, confirmDelivery, completeTrade, disputeTrade };
}
