import { cn } from "@/lib/utils";

interface HealthIndexChartProps {
  value: number;
  size?: "sm" | "md" | "lg";
}

export function HealthIndexChart({ value, size = "lg" }: HealthIndexChartProps) {
  const normalizedValue = Math.min(Math.max(value, 0), 100);
  const radius = size === "sm" ? 40 : size === "md" ? 60 : 80;
  const strokeWidth = size === "sm" ? 6 : size === "md" ? 8 : 10;
  const normalizedRadius = radius - strokeWidth * 2;
  const circumference = normalizedRadius * 2 * Math.PI;
  const strokeDasharray = `${circumference} ${circumference}`;
  const strokeDashoffset = circumference - (normalizedValue / 100) * circumference;

  // FBI interpretation: higher values = higher burnout risk
  const getHealthColor = (fbi: number) => {
    if (fbi >= 70) return "#ef4444"; // red - critical burnout
    if (fbi >= 50) return "#f97316"; // orange - high burnout
    if (fbi >= 30) return "#f59e0b"; // yellow - medium burnout
    if (fbi >= 10) return "#84cc16"; // lime - low burnout
    return "#10b981"; // green - healthy
  };

  const getHealthLabel = (fbi: number) => {
    if (fbi >= 70) return "Критическое";
    if (fbi >= 50) return "Высокое";
    if (fbi >= 30) return "Среднее";
    if (fbi >= 10) return "Низкое";
    return "Здоровье";
  };

  const healthColor = getHealthColor(normalizedValue);
  const healthLabel = getHealthLabel(normalizedValue);

  return (
    <div className="flex flex-col items-center">
      <div className="relative">
        <svg
          className={cn(
            "transform -rotate-90",
            size === "sm" ? "w-20 h-20" : size === "md" ? "w-32 h-32" : "w-40 h-40"
          )}
          width={radius * 2}
          height={radius * 2}
        >
          {/* Background circle */}
          <circle
            stroke="#e5e7eb"
            fill="transparent"
            strokeWidth={strokeWidth}
            r={normalizedRadius}
            cx={radius}
            cy={radius}
          />
          {/* Progress circle */}
          <circle
            stroke={healthColor}
            fill="transparent"
            strokeWidth={strokeWidth}
            strokeDasharray={strokeDasharray}
            strokeDashoffset={strokeDashoffset}
            strokeLinecap="round"
            r={normalizedRadius}
            cx={radius}
            cy={radius}
            className="transition-all duration-1000 ease-out"
          />
        </svg>
        {/* Center text */}
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span 
            className={cn(
              "font-bold",
              size === "sm" ? "text-lg" : size === "md" ? "text-2xl" : "text-3xl"
            )}
            style={{ color: healthColor }}
          >
            {Math.round(normalizedValue)}
          </span>
          <span 
            className={cn(
              "text-muted-foreground",
              size === "sm" ? "text-xs" : "text-sm"
            )}
          >
            из 100
          </span>
        </div>
      </div>
      
      <div className="mt-4 text-center">
        <p 
          className={cn(
            "font-semibold",
            size === "sm" ? "text-sm" : "text-lg"
          )}
          style={{ color: healthColor }}
        >
          {healthLabel}
        </p>
        <p className={cn(
          "text-muted-foreground",
          size === "sm" ? "text-xs" : "text-sm"
        )}>
          индекс выгорания
        </p>
      </div>
    </div>
  );
}