import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";

interface DistributionChartProps {
  data: {
    1?: { count: number; percentage: number; label?: string };
    2?: { count: number; percentage: number; label?: string };
    3?: { count: number; percentage: number; label?: string };
    4?: { count: number; percentage: number; label?: string };
    5?: { count: number; percentage: number; label?: string };
    [key: string]: { count: number; percentage: number; label?: string } | undefined;
  };
  factor: "clarity" | "recognition" | "meaning" | "control" | "energy" | "teamCohesion" | "lifeBalance" | "psychologicalSafety";
  totalResponses: number;
  height?: number;
}

export function DistributionChart({ data, factor, totalResponses, height = 300 }: DistributionChartProps) {
  const getFactorConfig = (factor: "clarity" | "recognition" | "meaning" | "control" | "energy" | "teamCohesion" | "lifeBalance" | "psychologicalSafety") => {
    const configs = {
      clarity: {
        name: "Ясность",
        color: "#3b82f6",
        labels: ["1 - Очень неясно", "2 - Неясно", "3 - Нейтрально", "4 - Ясно", "5 - Очень ясно"],
      },
      recognition: {
        name: "Признание", 
        color: "#f59e0b",
        labels: ["1 - Никогда", "2 - Редко", "3 - Иногда", "4 - Часто", "5 - Всегда"],
      },
      meaning: {
        name: "Смысл",
        color: "#10b981",
        labels: ["1 - Нет смысла", "2 - Мало смысла", "3 - Нейтрально", "4 - Есть смысл", "5 - Полный смысл"],
      },
      control: {
        name: "Контроль",
        color: "#8b5cf6",
        labels: ["1 - Нет контроля", "2 - Мало контроля", "3 - Нейтрально", "4 - Есть контроль", "5 - Полный контроль"],
      },
      teamCohesion: {
        name: "Сплочённость",
        color: "#06b6d4",
        labels: ["1 - Разобщены", "2 - Слабо сплочены", "3 - Нейтрально", "4 - Сплочены", "5 - Очень сплочены"],
      },
      lifeBalance: {
        name: "Баланс",
        color: "#84cc16",
        labels: ["1 - Нет баланса", "2 - Мало баланса", "3 - Нейтрально", "4 - Есть баланс", "5 - Отличный баланс"],
      },
      psychologicalSafety: {
        name: "Безопасность",
        color: "#ec4899",
        labels: ["1 - Небезопасно", "2 - Скорее нет", "3 - Нейтрально", "4 - Скорее да", "5 - Полностью безопасно"],
      },
      energy: {
        name: "Энергия",
        color: "#ef4444",
        labels: ["Истощение", "Низкая", "Нейтральная", "Высокая", "Пиковая"],
      },
    };
    return configs[factor] || configs.clarity;
  };

  const config = getFactorConfig(factor);

  // Transform data for recharts
  const chartData = factor === "energy" ? 
    // Energy has different keys and labels from API
    Object.entries(data).map(([key, value]) => ({
      rating: value?.label || key,
      count: value?.count || 0,
      percentage: value?.percentage || 0,
      fullLabel: value?.label || key,
    })) :
    // Regular 1-5 scale factors
    [1, 2, 3, 4, 5].map((rating) => ({
      rating: rating.toString(),
      count: data[rating]?.count || 0,
      percentage: data[rating]?.percentage || 0,
      fullLabel: config.labels[rating - 1],
    }));

  const chartConfig = {
    count: {
      label: "Количество ответов",
      color: config.color,
    },
  };

  // Calculate statistics
  const maxPercentage = Math.max(...chartData.map(d => d.percentage));
  const totalCount = chartData.reduce((sum, item) => sum + item.count, 0);
  const averageRating = factor === "energy" ? 
    "N/A" : 
    totalCount > 0 ? 
      chartData.reduce((sum, item) => sum + (parseInt(item.rating) * item.count), 0) / totalCount :
      null;

  return (
    <div className="w-full space-y-4">
      {/* Header with statistics */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <div className="w-3 h-3 rounded-full" style={{ backgroundColor: config.color }} />
          <span className="text-sm font-medium text-slate-900">{config.name}</span>
        </div>
        
        <div className="flex items-center space-x-4 text-xs text-slate-600">
          <div className="flex items-center space-x-1">
            <span>Всего ответов:</span>
            <span className="font-medium">{totalResponses}</span>
          </div>
          {averageRating !== "N/A" && averageRating !== null && (
            <div className="flex items-center space-x-1">
              <span>Средняя оценка:</span>
              <span className="font-medium">{(averageRating as number).toFixed(1)}</span>
            </div>
          )}
        </div>
      </div>

      {/* Chart */}
      <ChartContainer config={chartConfig} className="h-full">
        <ResponsiveContainer width="100%" height={height}>
          <BarChart data={chartData} margin={{ top: 20, right: 30, left: 20, bottom: 60 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
            <XAxis 
              dataKey="rating"
              stroke="#64748b"
              fontSize={12}
              angle={factor === "energy" ? -45 : 0}
              textAnchor={factor === "energy" ? "end" : "middle"}
              interval={0}
              height={factor === "energy" ? 80 : 60}
            />
            <YAxis 
              stroke="#64748b"
              fontSize={12}
              label={{ value: 'Процент ответов (%)', angle: -90, position: 'insideLeft' }}
            />
            <ChartTooltip
              content={
                <ChartTooltipContent
                  labelFormatter={(value, payload) => {
                    const item = payload?.[0]?.payload;
                    return item?.fullLabel || value;
                  }}
                  formatter={(value, name, props) => {
                    const item = props?.payload;
                    return [
                      `${value}% (${item?.count || 0} ответов)`,
                      "Доля ответов"
                    ];
                  }}
                />
              }
            />
            <Bar 
              dataKey="percentage" 
              fill={config.color}
              radius={[4, 4, 0, 0]}
              maxBarSize={60}
            />
          </BarChart>
        </ResponsiveContainer>
      </ChartContainer>

      {/* Distribution details */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-2 text-xs">
        {chartData.map((item, index) => (
          <div key={index} className="p-2 bg-slate-50 rounded-lg">
            <div className="font-medium text-slate-900">{item.rating}</div>
            <div className="text-slate-600">{item.count} ответов</div>
            <div className="font-medium" style={{ color: config.color }}>
              {item.percentage}%
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}