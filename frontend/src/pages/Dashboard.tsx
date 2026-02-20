import { useState } from 'react';
import { useCurrentAccount } from '@iota/dapp-kit';
import { useRegisterEntity, useEntityProfiles } from '../hooks/useEntityProfile';
import { useMyTrustScore } from '../hooks/useTrustScore';
import ScoreGauge from '../components/ScoreGauge';
import EntityCard from '../components/EntityCard';

export default function Dashboard() {
  const account = useCurrentAccount();
  const { registerEntity } = useRegisterEntity();
  const { data: profiles, refetch: refetchProfiles } = useEntityProfiles();
  const { data: trustScore } = useMyTrustScore();

  const [name, setName] = useState('');
  const [lei, setLei] = useState('');
  const [entityType, setEntityType] = useState(0);
  const [country, setCountry] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');

  if (!account) {
    return (
      <div className="text-center py-20">
        <h2 className="text-2xl font-bold text-gray-900 mb-4">Welcome to Tessera</h2>
        <p className="text-gray-600 mb-2">Trust, earned on-chain.</p>
        <p className="text-gray-500">Connect your wallet to get started.</p>
      </div>
    );
  }

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMessage('');
    try {
      await registerEntity(name, lei, entityType, country);
      setMessage('Entity registered successfully!');
      setName('');
      setLei('');
      setCountry('');
      refetchProfiles();
    } catch (err: any) {
      setMessage(`Error: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex items-start gap-8">
        {/* Score Section */}
        <div className="flex-1 bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Your Trust Score</h2>
          {trustScore ? (
            <div className="flex flex-col items-center">
              <ScoreGauge score={trustScore.score} />
              <div className="mt-6 grid grid-cols-2 gap-4 w-full">
                <div className="bg-gray-50 p-3 rounded-md">
                  <p className="text-xs text-gray-500">Trades Completed</p>
                  <p className="text-lg font-bold">{trustScore.tradesCompleted}</p>
                </div>
                <div className="bg-gray-50 p-3 rounded-md">
                  <p className="text-xs text-gray-500">Total Volume</p>
                  <p className="text-lg font-bold">${(trustScore.totalVolumeUsd / 100).toLocaleString()}</p>
                </div>
                <div className="bg-gray-50 p-3 rounded-md">
                  <p className="text-xs text-gray-500">Avg Speed</p>
                  <p className="text-lg font-bold">{trustScore.avgCompletionTimeHours}h</p>
                </div>
                <div className="bg-gray-50 p-3 rounded-md">
                  <p className="text-xs text-gray-500">Dispute Rate</p>
                  <p className="text-lg font-bold">{(trustScore.disputeRateBps / 100).toFixed(1)}%</p>
                </div>
              </div>
            </div>
          ) : (
            <div className="text-center py-8 text-gray-500">
              <p>No trust score yet.</p>
              <p className="text-sm">Complete trades to build your reputation.</p>
            </div>
          )}
        </div>

        {/* Registration Form */}
        <div className="flex-1 bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Register Entity</h2>
          <form onSubmit={handleRegister} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Entity Name</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
                placeholder="e.g., Kenya Flowers Ltd"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Legal Entity ID (LEI)</label>
              <input
                type="text"
                value={lei}
                onChange={(e) => setLei(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
                placeholder="e.g., 5493001KJTIIGC8Y1R12"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Entity Type</label>
              <select
                value={entityType}
                onChange={(e) => setEntityType(Number(e.target.value))}
                className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
              >
                <option value={0}>Exporter</option>
                <option value={1}>Importer</option>
                <option value={2}>Logistics Provider</option>
                <option value={3}>Bank</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Country Code (ISO)</label>
              <input
                type="text"
                value={country}
                onChange={(e) => setCountry(e.target.value.toUpperCase())}
                className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
                placeholder="e.g., KE"
                maxLength={2}
                required
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full bg-blue-600 text-white py-2 px-4 rounded-md text-sm font-medium hover:bg-blue-700 disabled:opacity-50"
            >
              {loading ? 'Registering...' : 'Register Entity'}
            </button>
            {message && (
              <p className={`text-sm ${message.startsWith('Error') ? 'text-red-600' : 'text-green-600'}`}>
                {message}
              </p>
            )}
          </form>
        </div>
      </div>

      {/* Entity Profiles */}
      {profiles && profiles.length > 0 && (
        <div>
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Your Entities</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {profiles.map((p) => (
              <EntityCard key={p.id} {...(p as any)} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
