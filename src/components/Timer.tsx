import { cn } from "@/lib/utils";

interface TimerProps {
  timeLeft: number;
  totalTime: number;
  className?: string;
}

export const Timer = ({ timeLeft, totalTime, className }: TimerProps) => {
  const percentage = (timeLeft / totalTime) * 100;
  const isLow = percentage < 25;
  const isCritical = percentage < 10;

  return (
    <div className={cn("text-center", className)}>
      <div className="relative w-20 h-20 mx-auto mb-2">
        <svg className="w-20 h-20 transform -rotate-90" viewBox="0 0 24 24">
          <circle
            cx="12"
            cy="12"
            r="10"
            stroke="currentColor"
            strokeWidth="2"
            fill="none"
            className="text-muted opacity-25"
          />
          <circle
            cx="12"
            cy="12"
            r="10"
            stroke="currentColor"
            strokeWidth="2"
            fill="none"
            strokeDasharray={`${2 * Math.PI * 10}`}
            strokeDashoffset={`${2 * Math.PI * 10 * (1 - percentage / 100)}`}
            className={cn(
              "transition-all duration-1000 ease-linear",
              isCritical ? "text-game-danger animate-pulse-game" :
              isLow ? "text-game-warning" : "text-game-primary"
            )}
            strokeLinecap="round"
          />
        </svg>
        <div className="absolute inset-0 flex items-center justify-center">
          <span className={cn(
            "text-xl font-bold",
            isCritical ? "text-game-danger animate-pulse-game" :
            isLow ? "text-game-warning" : "text-foreground"
          )}>
            {timeLeft}
          </span>
        </div>
      </div>
      <p className="text-sm text-muted-foreground">seconds left</p>
    </div>
  );
};