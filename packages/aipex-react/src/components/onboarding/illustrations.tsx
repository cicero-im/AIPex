import type React from "react";

interface IllustrationProps {
  className?: string;
}

export const WaveIllustration: React.FC<IllustrationProps> = ({
  className,
}) => (
  <svg viewBox="0 0 200 150" className={className} aria-hidden="true">
    <circle cx="100" cy="60" r="30" fill="#60A5FA" opacity="0.2" />
    <circle cx="100" cy="60" r="20" fill="#3B82F6" opacity="0.4" />
    <circle cx="100" cy="60" r="12" fill="#2563EB" />
    <text x="100" y="65" textAnchor="middle" fill="white" fontSize="14">
      Hi!
    </text>
    <path
      d="M60 110 Q80 95 100 110 Q120 125 140 110"
      stroke="#3B82F6"
      strokeWidth="3"
      fill="none"
      opacity="0.5"
    />
  </svg>
);

export const MicrophoneIllustration: React.FC<IllustrationProps> = ({
  className,
}) => (
  <svg viewBox="0 0 200 150" className={className} aria-hidden="true">
    <rect x="85" y="30" width="30" height="50" rx="15" fill="#3B82F6" />
    <path
      d="M70 65 Q70 100 100 100 Q130 100 130 65"
      stroke="#60A5FA"
      strokeWidth="3"
      fill="none"
    />
    <line
      x1="100"
      y1="100"
      x2="100"
      y2="120"
      stroke="#60A5FA"
      strokeWidth="3"
    />
    <line
      x1="80"
      y1="120"
      x2="120"
      y2="120"
      stroke="#60A5FA"
      strokeWidth="3"
      strokeLinecap="round"
    />
    {[0, 1, 2].map((i) => (
      <circle
        key={`ripple-${i}`}
        cx="100"
        cy="55"
        r={25 + i * 12}
        fill="none"
        stroke="#3B82F6"
        strokeWidth="1"
        opacity={0.3 - i * 0.1}
      />
    ))}
  </svg>
);

export const FormIllustration: React.FC<IllustrationProps> = ({
  className,
}) => (
  <svg viewBox="0 0 200 150" className={className} aria-hidden="true">
    <rect
      x="50"
      y="20"
      width="100"
      height="110"
      rx="8"
      fill="#F3F4F6"
      stroke="#D1D5DB"
      strokeWidth="2"
    />
    <rect x="65" y="40" width="70" height="12" rx="3" fill="#E5E7EB" />
    <rect x="65" y="60" width="70" height="12" rx="3" fill="#E5E7EB" />
    <rect x="65" y="80" width="70" height="12" rx="3" fill="#E5E7EB" />
    <rect x="65" y="40" width="40" height="12" rx="3" fill="#BFDBFE" />
    <rect x="65" y="60" width="55" height="12" rx="3" fill="#BFDBFE" />
    <circle cx="145" cy="46" r="8" fill="#22C55E" />
    <path
      d="M141 46 L144 49 L149 43"
      stroke="white"
      strokeWidth="2"
      fill="none"
    />
    <circle cx="145" cy="66" r="8" fill="#22C55E" />
    <path
      d="M141 66 L144 69 L149 63"
      stroke="white"
      strokeWidth="2"
      fill="none"
    />
    <rect x="80" y="100" width="40" height="16" rx="4" fill="#3B82F6" />
    <text
      x="100"
      y="112"
      textAnchor="middle"
      fill="white"
      fontSize="8"
      fontWeight="bold"
    >
      Submit
    </text>
  </svg>
);

export const ChatIllustration: React.FC<IllustrationProps> = ({
  className,
}) => (
  <svg viewBox="0 0 200 150" className={className} aria-hidden="true">
    <rect x="40" y="50" width="80" height="30" rx="12" fill="#DBEAFE" />
    <text x="80" y="70" textAnchor="middle" fill="#1E40AF" fontSize="10">
      Help me fill this
    </text>
    <rect x="80" y="90" width="80" height="30" rx="12" fill="#3B82F6" />
    <text x="120" y="110" textAnchor="middle" fill="white" fontSize="10">
      Sure! What's your name?
    </text>
  </svg>
);

export const DoneIllustration: React.FC<IllustrationProps> = ({
  className,
}) => (
  <svg viewBox="0 0 200 150" className={className} aria-hidden="true">
    <circle cx="100" cy="70" r="40" fill="#DCFCE7" />
    <circle cx="100" cy="70" r="30" fill="#22C55E" />
    <path
      d="M85 70 L95 80 L115 60"
      stroke="white"
      strokeWidth="4"
      fill="none"
      strokeLinecap="round"
    />
    <text
      x="100"
      y="125"
      textAnchor="middle"
      fill="#166534"
      fontSize="12"
      fontWeight="bold"
    >
      You're all set!
    </text>
  </svg>
);

export const illustrations = {
  wave: WaveIllustration,
  microphone: MicrophoneIllustration,
  form: FormIllustration,
  chat: ChatIllustration,
  done: DoneIllustration,
} as const;
