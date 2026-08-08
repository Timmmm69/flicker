import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { format } from "date-fns";

interface EnergyChartProps {
  data: Array<{
    week: string;
    energy: number; // Now represents wellbeing index 0-100
    date: string;
    rawData?: {
      clarity: number;
      recognition: number;
      meaning: number;
      control: number;
      originalEnergy: number;
    };
  }>;
}

export function EnergyChart({ data }: EnergyChartProps) {
  const formatDate = (dateString: string) => {
    try {
      return format(new Date(dateString), "dd MMM");
    } catch {
      return dateString;
    }
  };

  const getWellbeingColor = (index: number) => {
    if (index >= 70) return "#10b981"; // green - high wellbeing
    if (index >= 30) return "#f59e0b"; // yellow - medium wellbeing  
    return "#ef4444"; // red - needs attention
  };

  return (
    <div className="w-full h-96">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 20, right: 30, left: 20, bottom: 20 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
          <XAxis 
            dataKey="date" 
            tickFormatter={formatDate}
            stroke="#6b7280"
          />
          <YAxis 
            domain={[0, 100]}
            stroke="#6b7280"
            tickFormatter={(value) => `${value}`}
          />
          <Tooltip 
            content={({ active, payload, label }) => {
              if (active && payload && payload.length) {
                const data = payload[0].payload;
                return (
                  <div className="bg-background border border-border rounded-lg p-3 shadow-lg">
                    <p className="font-medium">{`Неделя: ${formatDate(label)}`}</p>
                    <p className="text-primary">{`Индекс благополучия: ${payload[0].value}`}</p>
                    {data.rawData && (
                      <div className="mt-2 text-xs text-muted-foreground space-y-1">
                        <p>Компоненты:</p>
                        <p>• Ясность: {data.rawData.clarity}/5</p>
                        <p>• Признание: {data.rawData.recognition}/5</p>
                        <p>• Смысл: {data.rawData.meaning}/5</p>
                        <p>• Контроль: {data.rawData.control}/5</p>
                        <p>• Энергия: {data.rawData.originalEnergy}/100</p>
                      </div>
                    )}
                  </div>
                );
              }
              return null;
            }}
          />
          <Line 
            type="monotone" 
            dataKey="energy" 
            stroke="#3b82f6"
            strokeWidth={3}
            dot={{ fill: "#3b82f6", strokeWidth: 2, r: 6 }}
            activeDot={{ r: 8, fill: "#1d4ed8" }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}