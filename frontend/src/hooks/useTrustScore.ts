import { useCurrentAccount, useIotaClient } from '@iota/dapp-kit';
import { PACKAGE_ID } from '../config/constants';
import { useQuery } from '@tanstack/react-query';

export interface TrustScoreData {
  id: string;
  entity: string;
  score: number;
  tradesCompleted: number;
  totalVolumeUsd: number;
  avgCompletionTimeHours: number;
  disputeRateBps: number;
  lastUpdated: number;
  attestationHash: string;
}

export function useMyTrustScore() {
  const account = useCurrentAccount();
  const client = useIotaClient();

  return useQuery({
    queryKey: ['trust-score', account?.address],
    queryFn: async (): Promise<TrustScoreData | null> => {
      if (!account?.address) return null;
      const objects = await client.getOwnedObjects({
        owner: account.address,
        filter: { StructType: `${PACKAGE_ID}::trust_score::TrustScore` },
        options: { showContent: true },
      });
      if (objects.data.length === 0) return null;
      const fields = (objects.data[0].data?.content as any)?.fields;
      return {
        id: objects.data[0].data?.objectId || '',
        entity: fields?.entity,
        score: Number(fields?.score),
        tradesCompleted: Number(fields?.trades_completed),
        totalVolumeUsd: Number(fields?.total_volume_usd),
        avgCompletionTimeHours: Number(fields?.avg_completion_time_hours),
        disputeRateBps: Number(fields?.dispute_rate_bps),
        lastUpdated: Number(fields?.last_updated),
        attestationHash: fields?.attestation_hash,
      };
    },
    enabled: !!account?.address,
  });
}

export function useTrustScoreByAddress(address: string | undefined) {
  const client = useIotaClient();

  return useQuery({
    queryKey: ['trust-score-lookup', address],
    queryFn: async (): Promise<TrustScoreData | null> => {
      if (!address) return null;
      const objects = await client.getOwnedObjects({
        owner: address,
        filter: { StructType: `${PACKAGE_ID}::trust_score::TrustScore` },
        options: { showContent: true },
      });
      if (objects.data.length === 0) return null;
      const fields = (objects.data[0].data?.content as any)?.fields;
      return {
        id: objects.data[0].data?.objectId || '',
        entity: fields?.entity,
        score: Number(fields?.score),
        tradesCompleted: Number(fields?.trades_completed),
        totalVolumeUsd: Number(fields?.total_volume_usd),
        avgCompletionTimeHours: Number(fields?.avg_completion_time_hours),
        disputeRateBps: Number(fields?.dispute_rate_bps),
        lastUpdated: Number(fields?.last_updated),
        attestationHash: fields?.attestation_hash,
      };
    },
    enabled: !!address && address.startsWith('0x'),
  });
}
