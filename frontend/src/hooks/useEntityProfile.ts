import { useCurrentAccount, useSignAndExecuteTransaction, useIotaClient } from '@iota/dapp-kit';
import { Transaction } from '@iota/iota-sdk/transactions';
import { PACKAGE_ID, CLOCK_ID } from '../config/constants';
import { useQuery } from '@tanstack/react-query';

export function useRegisterEntity() {
  const { mutateAsync: signAndExecute } = useSignAndExecuteTransaction();

  const registerEntity = async (
    name: string,
    legalEntityId: string,
    entityType: number,
    countryCode: string,
  ) => {
    const tx = new Transaction();
    tx.moveCall({
      target: `${PACKAGE_ID}::entity_registry::register_entity_and_transfer`,
      arguments: [
        tx.pure.string(name),
        tx.pure.string(legalEntityId),
        tx.pure.u8(entityType),
        tx.pure.string(countryCode),
        tx.object(CLOCK_ID),
      ],
    });
    return signAndExecute({ transaction: tx });
  };

  return { registerEntity };
}

export function useEntityProfiles() {
  const account = useCurrentAccount();
  const client = useIotaClient();

  return useQuery({
    queryKey: ['entity-profiles', account?.address],
    queryFn: async () => {
      if (!account?.address) return [];
      const objects = await client.getOwnedObjects({
        owner: account.address,
        filter: { StructType: `${PACKAGE_ID}::entity_registry::EntityProfile` },
        options: { showContent: true },
      });
      return objects.data.map((obj) => {
        const fields = (obj.data?.content as any)?.fields;
        return {
          id: obj.data?.objectId,
          name: fields?.name,
          legalEntityId: fields?.legal_entity_id,
          entityType: Number(fields?.entity_type),
          countryCode: fields?.country_code,
          registeredAt: Number(fields?.registered_at),
        };
      });
    },
    enabled: !!account?.address,
  });
}
