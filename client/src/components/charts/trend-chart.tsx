import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import { format } from "date-fns";

interface TrendChartProps {
  data: Array<{
    date: string;
    value: number;
    week?: string;
  }>;
  factor: "clarity" | "recognition" | "meaning" | "control" | "energy" | "teamCohesion" | "lifeBalance" | "psychologicalSafety";
  height?: number;
}

export function TrendChart({ data, factor, height = 300 }: TrendChartProps) {
  const formatDate = (dateString: string) => {
    try {
      return format(new Date(dateString), "dd MMM");
    } catch {
      return dateString;
    }
  };

  const getFactorConfig = (factor: "clarity" | "recognition" | "meaning" | "control" | "energy" | "teamCohesion" | "lifeBalance" | "psychologicalSafety") => {
    const configs = {
      clarity: {
        name: "Ясность",
        color: "#3b82f6",
        domain: [1, 5] as [number, number],
        formatter: (value: number) => `${value.toFixed(1)}/5`,
      },
      recognition: {
        name: "Признание", 
        color: "#f59e0b",
        domain: [1, 5] as [number, number],
        formatter: (value: number) => `${value.toFixed(1)}/5`,
      },
      meaning: {
        name: "Смысл",
        color: "#10b981",
        domain: [1, 5] as [number, number],
        formatter: (value: number) => `${value.toFixed(1)}/5`,
      },
      control: {
        name: "Контроль",
        color: "#8b5cf6",
        domain: [1, 5] as [number, number],
        formatter: (value: number) => `${value.toFixed(1)}/5`,
      },
      teamCohesion: {
        name: "Сплочённость",
        color: "#06b6d4",
        domain: [1, 5] as [number, number],
        formatter: (value: number) => `${value.toFixed(1)}/5`,
      },
      lifeBalance: {
        name: "Баланс",
        color: "#84cc16",
        domain: [1, 5] as [number, number],
        formatter: (value: number) => `${value.toFixed(1)}/5`,
      },
      psychologicalSafety: {
        name: "Безопасность",
        color: "#ec4899",
        domain: [1, 5] as [number, number],
        formatter: (value: number) => `${value.toFixed(1)}/5`,
      },
      energy: {
        name: "Энергия",
        color: "#ef4444",
        domain: [-100, 100] as [number, number],
        formatter: (value: number) => `${value > 0 ? '+' : ''}${value.toFixed(0)}`,
      },
    };
    return configs[factor] || configs.clarity;
  };

  const config = getFactorConfig(factor);
  
  const chartConfig = {
    value: {
      label: config.name,
      color: config.color,
    },
  };

  // Calculate trend direction
  const trend = data.length >= 2 ? 
    data[data.length - 1].value > data[0].value ? "up" : 
    data[data.length - 1].value < data[0].value ? "down" : "stable" 
    : "stable";

  const getTrendColor = () => {
    switch(trend) {
      case "up": return "#10b981";
      case "down": return "#ef4444"; 
      default: return "#6b7280";
    }
  };

  return (
    <div className="w-full space-y-4">
      {/* Trend indicator */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <div className="w-3 h-3 rounded-full" style={{ backgroundColor: config.color }} />
          <span className="text-sm font-medium text-slate-900">{config.name}</span>
        </div>
        
        {data.length >= 2 && (
          <div className="flex items-center space-x-1">
            <div 
              className="text-xs px-2 py-1 rounded-full"
              style={{ 
                backgroundColor: getTrendColor() + "15", 
                color: getTrendColor() 
              }}
            >
              {trend === "up" ? "↗ Рост" : trend === "down" ? "↘ Спад" : "→ Стабильно"}
            </div>
          </div>
        )}
      </div>

      {/* Chart */}
      <ChartContainer config={chartConfig} className="h-full">
        <ResponsiveContainer width="100%" height={height}>
          <LineChart data={data} margin={{ top: 20, right: 30, left: 20, bottom: 20 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
            <XAxis 
              dataKey="date" 
              tickFormatter={formatDate}
              stroke="#64748b"
              fontSize={12}
            />
            <YAxis 
              domain={config.domain}
              stroke="#64748b"
              fontSize={12}
              tickFormatter={config.formatter}
            />
            <ChartTooltip
              content={
                <ChartTooltipContent
                  labelFormatter={(value) => `Дата: ${formatDate(value as string)}`}
                  formatter={(value, name) => [
                    config.formatter(value as number),
                    config.name
                  ]}
                />
              }
            />
            <Line 
              type="monotone" 
              dataKey="value" 
              stroke={config.color}
              strokeWidth={3}
              dot={{ 
                fill: config.color, 
                strokeWidth: 2, 
                r: 4,
                fillOpacity: 0.8
              }}
              activeDot={{ 
                r: 6, 
                fill: config.color,
                stroke: "#ffffff",
                strokeWidth: 2
              }}
            />
          </LineChart>
        </ResponsiveContainer>
      </ChartContainer>
    </div>
  );
}