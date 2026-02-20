import { EXPLORER_URL, NETWORK } from '../config/constants';

interface EntityCardProps {
  id: string;
  name: string;
  legalEntityId: string;
  entityType: number;
  countryCode: string;
  registeredAt: number;
}

const entityTypeLabels: Record<number, string> = {
  0: 'Exporter',
  1: 'Importer',
  2: 'Logistics',
  3: 'Bank',
};

export default function EntityCard({ id, name, legalEntityId, entityType, countryCode, registeredAt }: EntityCardProps) {
  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
      <div className="flex items-center justify-between mb-2">
        <h3 className="font-semibold text-gray-900">{name}</h3>
        <span className="px-2 py-1 bg-blue-100 text-blue-700 rounded text-xs font-medium">
          {entityTypeLabels[entityType] || 'Unknown'}
        </span>
      </div>
      <div className="space-y-1 text-sm text-gray-600">
        <p>LEI: {legalEntityId}</p>
        <p>Country: {countryCode}</p>
        <p>Registered: {new Date(registeredAt).toLocaleDateString()}</p>
        <a
          href={`${EXPLORER_URL}/object/${id}?network=${NETWORK}`}
          target="_blank"
          rel="noopener noreferrer"
          className="text-blue-600 hover:underline text-xs"
        >
          View on Explorer
        </a>
      </div>
    </div>
  );
}
