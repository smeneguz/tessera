interface TradeTimelineProps {
  status: number;
}

const steps = [
  { label: 'Initiated', status: 0 },
  { label: 'Payment Confirmed', status: 1 },
  { label: 'Goods Delivered', status: 2 },
  { label: 'Completed', status: 3 },
];

export default function TradeTimeline({ status }: TradeTimelineProps) {
  const isDisputed = status === 4;

  return (
    <div className="flex items-center gap-2 my-4">
      {steps.map((step, i) => {
        const isActive = status >= step.status && !isDisputed;
        const isCurrent = status === step.status && !isDisputed;
        return (
          <div key={step.status} className="flex items-center gap-2">
            <div className="flex flex-col items-center">
              <div
                className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold ${
                  isActive
                    ? 'bg-green-500 text-white'
                    : 'bg-gray-200 text-gray-500'
                } ${isCurrent ? 'ring-2 ring-green-300' : ''}`}
              >
                {isActive ? '\u2713' : i + 1}
              </div>
              <span className={`text-xs mt-1 ${isActive ? 'text-green-700 font-medium' : 'text-gray-400'}`}>
                {step.label}
              </span>
            </div>
            {i < steps.length - 1 && (
              <div className={`w-12 h-0.5 ${status > step.status && !isDisputed ? 'bg-green-500' : 'bg-gray-200'}`} />
            )}
          </div>
        );
      })}
      {isDisputed && (
        <div className="ml-4 px-3 py-1 bg-red-100 text-red-700 rounded-full text-sm font-medium">
          Disputed
        </div>
      )}
    </div>
  );
}
