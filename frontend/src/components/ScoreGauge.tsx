interface ScoreGaugeProps {
  score: number;
  size?: number;
}

function getScoreColor(score: number): string {
  if (score <= 300) return '#dc3545';
  if (score <= 600) return '#ffc107';
  return '#198754';
}

function getScoreLabel(score: number): string {
  if (score <= 300) return 'High Risk';
  if (score <= 600) return 'Moderate';
  return 'Trusted';
}

export default function ScoreGauge({ score, size = 200 }: ScoreGaugeProps) {
  const radius = size / 2 - 20;
  const circumference = 2 * Math.PI * radius;
  const progress = (score / 1000) * circumference;
  const color = getScoreColor(score);
  const label = getScoreLabel(score);

  return (
    <div className="flex flex-col items-center">
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="#e9ecef"
          strokeWidth="12"
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth="12"
          strokeDasharray={circumference}
          strokeDashoffset={circumference - progress}
          strokeLinecap="round"
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
          style={{ transition: 'stroke-dashoffset 0.5s ease' }}
        />
        <text
          x={size / 2}
          y={size / 2 - 10}
          textAnchor="middle"
          fontSize="36"
          fontWeight="bold"
          fill={color}
        >
          {score}
        </text>
        <text
          x={size / 2}
          y={size / 2 + 20}
          textAnchor="middle"
          fontSize="14"
          fill="#6c757d"
        >
          / 1000
        </text>
      </svg>
      <span
        className="mt-2 px-3 py-1 rounded-full text-sm font-medium text-white"
        style={{ backgroundColor: color }}
      >
        {label}
      </span>
    </div>
  );
}
