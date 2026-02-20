import { useState } from 'react';
import { useCurrentAccount, useIotaClient } from '@iota/dapp-kit';
import { useTradeActions } from '../hooks/useTradeRecord';
import { useNotarize } from '../hooks/useNotarization';
import DocumentUpload from '../components/DocumentUpload';
import TradeTimeline from '../components/TradeTimeline';

export default function RecordTrade() {
  const account = useCurrentAccount();
  const client = useIotaClient();
  const { initiateTrade, confirmPayment, confirmDelivery, completeTrade } = useTradeActions();
  const { notarize } = useNotarize();

  const [counterparty, setCounterparty] = useState('');
  const [commodity, setCommodity] = useState('');
  const [valueUsd, setValueUsd] = useState('');
  const [docHash, setDocHash] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [tradeId, setTradeId] = useState('');

  // Trade lookup state
  const [lookupId, setLookupId] = useState('');
  const [tradeData, setTradeData] = useState<any>(null);

  if (!account) {
    return <p className="text-center py-20 text-gray-500">Connect your wallet to record trades.</p>;
  }

  const handleInitiate = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMessage('');
    try {
      const result = await initiateTrade(
        counterparty,
        commodity,
        Math.round(Number(valueUsd) * 100),
        docHash || 'no-documents',
      );

      const createdObj = (result as any).objectChanges?.find(
        (c: any) => c.type === 'created' && c.objectType?.includes('TradeRecord'),
      );
      const newTradeId = createdObj?.objectId || '';
      setTradeId(newTradeId);
      setMessage(`Trade initiated! ID: ${newTradeId}`);

      // Auto-notarize if hash is provided
      if (docHash && newTradeId) {
        await notarize(docHash, 'trade_documents', newTradeId);
        setMessage((prev) => prev + ' | Documents notarized on-chain.');
      }
    } catch (err: any) {
      setMessage(`Error: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  const handleLookup = async () => {
    if (!lookupId) return;
    try {
      const obj = await client.getObject({
        id: lookupId,
        options: { showContent: true },
      });
      const fields = (obj.data?.content as any)?.fields;
      if (fields) {
        setTradeData({
          id: obj.data?.objectId,
          exporter: fields.exporter,
          importer: fields.importer,
          commodity: fields.commodity,
          valueUsd: Number(fields.value_usd),
          status: Number(fields.status),
          paymentConfirmed: fields.payment_confirmed,
          goodsDelivered: fields.goods_delivered,
        });
      }
    } catch {
      setMessage('Trade not found.');
    }
  };

  const handleAction = async (action: string) => {
    const id = tradeData?.id || tradeId;
    if (!id) return;
    setLoading(true);
    setMessage('');
    try {
      if (action === 'payment') await confirmPayment(id);
      if (action === 'delivery') await confirmDelivery(id);
      if (action === 'complete') await completeTrade(id);
      setMessage(`Action "${action}" executed successfully!`);
      // Refresh trade data
      if (tradeData) {
        setLookupId(id);
        await handleLookup();
      }
    } catch (err: any) {
      setMessage(`Error: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Initiate Trade Form */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Initiate New Trade</h2>
        <form onSubmit={handleInitiate} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Counterparty Address</label>
              <input
                type="text"
                value={counterparty}
                onChange={(e) => setCounterparty(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm font-mono"
                placeholder="0x..."
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Commodity</label>
              <input
                type="text"
                value={commodity}
                onChange={(e) => setCommodity(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
                placeholder="e.g., Coffee"
                required
              />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Value (USD)</label>
            <input
              type="number"
              value={valueUsd}
              onChange={(e) => setValueUsd(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
              placeholder="e.g., 50000"
              required
            />
          </div>
          <DocumentUpload onHashComputed={setDocHash} />
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-blue-600 text-white py-2 px-4 rounded-md text-sm font-medium hover:bg-blue-700 disabled:opacity-50"
          >
            {loading ? 'Processing...' : 'Initiate Trade'}
          </button>
        </form>
        {message && (
          <p className={`mt-3 text-sm ${message.startsWith('Error') ? 'text-red-600' : 'text-green-600'}`}>
            {message}
          </p>
        )}
      </div>

      {/* Trade Lifecycle */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Trade Lifecycle</h2>
        <div className="flex gap-2 mb-4">
          <input
            type="text"
            value={lookupId}
            onChange={(e) => setLookupId(e.target.value)}
            className="flex-1 px-3 py-2 border border-gray-300 rounded-md text-sm font-mono"
            placeholder="Enter Trade Record Object ID (0x...)"
          />
          <button
            onClick={handleLookup}
            className="px-4 py-2 bg-gray-100 text-gray-700 rounded-md text-sm font-medium hover:bg-gray-200"
          >
            Load
          </button>
        </div>

        {tradeData && (
          <div className="space-y-4">
            <TradeTimeline status={tradeData.status} />
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <span className="text-gray-500">Exporter:</span>
                <span className="ml-2 font-mono text-xs">{tradeData.exporter}</span>
              </div>
              <div>
                <span className="text-gray-500">Importer:</span>
                <span className="ml-2 font-mono text-xs">{tradeData.importer}</span>
              </div>
              <div>
                <span className="text-gray-500">Commodity:</span>
                <span className="ml-2">{tradeData.commodity}</span>
              </div>
              <div>
                <span className="text-gray-500">Value:</span>
                <span className="ml-2">${(tradeData.valueUsd / 100).toLocaleString()}</span>
              </div>
            </div>
            <div className="flex gap-2 mt-4">
              <button
                onClick={() => handleAction('payment')}
                disabled={loading || tradeData.status >= 3}
                className="px-4 py-2 bg-yellow-500 text-white rounded-md text-sm font-medium hover:bg-yellow-600 disabled:opacity-50"
              >
                Confirm Payment
              </button>
              <button
                onClick={() => handleAction('delivery')}
                disabled={loading || tradeData.status >= 3}
                className="px-4 py-2 bg-green-500 text-white rounded-md text-sm font-medium hover:bg-green-600 disabled:opacity-50"
              >
                Confirm Delivery
              </button>
              <button
                onClick={() => handleAction('complete')}
                disabled={loading || tradeData.status >= 3}
                className="px-4 py-2 bg-blue-600 text-white rounded-md text-sm font-medium hover:bg-blue-700 disabled:opacity-50"
              >
                Complete Trade
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
