import { useState } from 'react';
import { useTrustScoreByAddress } from '../hooks/useTrustScore';
import ScoreGauge from '../components/ScoreGauge';

export default function TradeFinance() {
  const [address, setAddress] = useState('');
  const [queryAddr, setQueryAddr] = useState<string | undefined>();
  const { data: score, isLoading } = useTrustScoreByAddress(queryAddr);

  const handleCheck = (e: React.FormEvent) => {
    e.preventDefault();
    setQueryAddr(address);
  };

  const isApproved = score && score.score >= 600;
  const creditLimit = score ? Math.floor((score.score / 1000) * 100000) : 0;

  return (
    <div className="space-y-8">
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-2">Trade Finance Access</h2>
        <p className="text-gray-500 text-sm mb-4">
          See how a trade finance provider uses Tessera scores for instant credit decisions.
        </p>
        <form onSubmit={handleCheck} className="flex gap-2">
          <input
            type="text"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            className="flex-1 px-3 py-2 border border-gray-300 rounded-md text-sm font-mono"
            placeholder="Enter borrower's IOTA address (0x...)"
          />
          <button
            type="submit"
            className="px-6 py-2 bg-blue-600 text-white rounded-md text-sm font-medium hover:bg-blue-700"
          >
            Check Eligibility
          </button>
        </form>
      </div>

      {isLoading && <p className="text-center text-gray-500">Checking score...</p>}

      {score && (
        <div className="grid grid-cols-2 gap-6">
          {/* Score Result */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <h3 className="font-semibold text-gray-900 mb-4">Borrower Score</h3>
            <div className="flex justify-center">
              <ScoreGauge score={score.score} size={160} />
            </div>
            <div className="mt-4 text-center">
              {isApproved ? (
                <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                  <p className="text-green-700 font-semibold text-lg">Pre-Approved</p>
                  <p className="text-green-600">
                    Invoice financing up to <span className="font-bold">${creditLimit.toLocaleString()}</span>
                  </p>
                </div>
              ) : (
                <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                  <p className="text-red-700 font-semibold text-lg">Not Eligible</p>
                  <p className="text-red-600">Score must be 600+ for pre-approval</p>
                </div>
              )}
            </div>
          </div>

          {/* Comparison */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <h3 className="font-semibold text-gray-900 mb-4">Process Comparison</h3>
            <div className="space-y-4">
              <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
                <h4 className="font-medium text-gray-700 mb-2">Traditional Process</h4>
                <ul className="space-y-2 text-sm text-gray-600">
                  <li>Time: 5-10 business days</li>
                  <li>Cost: $500-$2,000+ credit report</li>
                  <li>Data: Self-reported, stale</li>
                  <li>Verification: Manual, slow</li>
                  <li>Access: Limited for SMEs in emerging markets</li>
                </ul>
              </div>
              <div className="bg-blue-50 rounded-lg p-4 border border-blue-200">
                <h4 className="font-medium text-blue-700 mb-2">With Tessera</h4>
                <ul className="space-y-2 text-sm text-blue-600">
                  <li>Time: Instant</li>
                  <li>Cost: $0</li>
                  <li>Data: On-chain, real trade history</li>
                  <li>Verification: Automatic, cryptographic</li>
                  <li>Access: Global, permissionless</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      )}

      {queryAddr && !isLoading && !score && (
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 text-center">
          <p className="text-gray-500">No Tessera Trust Score found for this address.</p>
          <p className="text-gray-400 text-sm mt-1">The borrower needs to complete trades and mint a score first.</p>
        </div>
      )}
    </div>
  );
}
