import { useState } from 'react';
import { useTrustScoreByAddress } from '../hooks/useTrustScore';
import ScoreGauge from '../components/ScoreGauge';
import { EXPLORER_URL, NETWORK } from '../config/constants';

export default function VerifyScore() {
  const [address, setAddress] = useState('');
  const [queryAddr, setQueryAddr] = useState<string | undefined>();
  const { data: score, isLoading } = useTrustScoreByAddress(queryAddr);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setQueryAddr(address);
  };

  // Recompute expected score for tamper check
  const recomputeScore = (s: typeof score) => {
    if (!s) return 0;
    const base = Math.min(s.tradesCompleted * 100, 400);
    const volume = Math.min(Math.floor(s.totalVolumeUsd / 100_000), 200);
    const speed = Math.max(200 - s.avgCompletionTimeHours, 0);
    const reliability = Math.max(200 - s.disputeRateBps * 2, 0);
    return Math.min(base + volume + speed + reliability, 1000);
  };

  const expectedScore = score ? recomputeScore(score) : 0;
  const isTampered = score ? score.score !== expectedScore : false;

  return (
    <div className="space-y-8">
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Verify Trust Score</h2>
        <p className="text-gray-500 text-sm mb-4">
          Enter any IOTA address to view their Tessera Trust Score.
        </p>
        <form onSubmit={handleSearch} className="flex gap-2">
          <input
            type="text"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            className="flex-1 px-3 py-2 border border-gray-300 rounded-md text-sm font-mono"
            placeholder="Enter IOTA address (0x...)"
          />
          <button
            type="submit"
            className="px-6 py-2 bg-blue-600 text-white rounded-md text-sm font-medium hover:bg-blue-700"
          >
            Search
          </button>
        </form>
      </div>

      {isLoading && <p className="text-center text-gray-500">Loading...</p>}

      {score && (
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <div className="flex items-start gap-8">
            <ScoreGauge score={score.score} />
            <div className="flex-1 space-y-4">
              <div>
                <h3 className="font-semibold text-gray-900">Score Breakdown</h3>
                <div className="grid grid-cols-2 gap-3 mt-2">
                  <div className="bg-gray-50 p-3 rounded-md">
                    <p className="text-xs text-gray-500">Trades Completed</p>
                    <p className="text-lg font-bold">{score.tradesCompleted}</p>
                  </div>
                  <div className="bg-gray-50 p-3 rounded-md">
                    <p className="text-xs text-gray-500">Total Volume</p>
                    <p className="text-lg font-bold">${(score.totalVolumeUsd / 100).toLocaleString()}</p>
                  </div>
                  <div className="bg-gray-50 p-3 rounded-md">
                    <p className="text-xs text-gray-500">Avg Completion Speed</p>
                    <p className="text-lg font-bold">{score.avgCompletionTimeHours}h</p>
                  </div>
                  <div className="bg-gray-50 p-3 rounded-md">
                    <p className="text-xs text-gray-500">Dispute Rate</p>
                    <p className="text-lg font-bold">{(score.disputeRateBps / 100).toFixed(1)}%</p>
                  </div>
                </div>
              </div>

              {/* Tamper Check */}
              <div className={`p-3 rounded-md ${isTampered ? 'bg-red-50 border border-red-200' : 'bg-green-50 border border-green-200'}`}>
                <p className={`text-sm font-medium ${isTampered ? 'text-red-700' : 'text-green-700'}`}>
                  {isTampered
                    ? `Tamper detected! On-chain: ${score.score}, Expected: ${expectedScore}`
                    : 'Integrity verified - score matches on-chain data'}
                </p>
              </div>

              <div className="flex gap-3">
                <a
                  href={`${EXPLORER_URL}/object/${score.id}?network=${NETWORK}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-blue-600 hover:underline text-sm"
                >
                  View Score on Explorer
                </a>
                <span className="text-gray-300">|</span>
                <span className="text-gray-500 text-sm">
                  Last Updated: {new Date(score.lastUpdated).toLocaleString()}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {queryAddr && !isLoading && !score && (
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 text-center">
          <p className="text-gray-500">No Tessera Trust Score found for this address.</p>
        </div>
      )}
    </div>
  );
}
