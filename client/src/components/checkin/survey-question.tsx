import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { cn } from "@/lib/utils";

interface SurveyQuestionProps {
  question: {
    id: string;
    title: string;
    question: string;
    type: "scale" | "slider";
    options?: string[];
    leftLabel?: string;
    rightLabel?: string;
  };
  value?: number;
  onAnswer: (value: number) => void;
}

export function SurveyQuestion({ question, value, onAnswer }: SurveyQuestionProps) {
  const handleSliderChange = (values: number[]) => {
    onAnswer(values[0]);
  };

  return (
    <div className="space-y-8" data-testid={`survey-question-${question.id}`}>
      {/* Question Header */}
      <div className="text-center">
        <h2 className="text-xl font-semibold text-foreground mb-2">{question.title}</h2>
        <p className="text-lg text-muted-foreground leading-relaxed max-w-2xl mx-auto">
          {question.question}
        </p>
      </div>

      {/* Answer Options */}
      {question.type === "scale" && question.options && (
        <div className="space-y-3 max-w-2xl mx-auto">
          {question.options.map((option, index) => {
            const optionValue = index + 1;
            const isSelected = value === optionValue;
            
            return (
              <Button
                key={index}
                variant={isSelected ? "default" : "outline"}
                className={cn(
                  "w-full p-6 h-auto text-left justify-start transition-all duration-200",
                  isSelected && "bg-primary text-primary-foreground shadow-lg scale-105"
                )}
                onClick={() => onAnswer(optionValue)}
                data-testid={`option-${optionValue}`}
              >
                <div className="flex items-center space-x-4 w-full">
                  <div 
                    className={cn(
                      "w-8 h-8 rounded-full border-2 flex items-center justify-center text-sm font-bold",
                      isSelected 
                        ? "border-primary-foreground text-primary-foreground" 
                        : "border-muted-foreground text-muted-foreground"
                    )}
                  >
                    {optionValue}
                  </div>
                  <p className="text-sm leading-relaxed">{option}</p>
                </div>
              </Button>
            );
          })}
        </div>
      )}

      {question.type === "slider" && (
        <div className="max-w-2xl mx-auto space-y-6">
          <Card className="bg-gradient-to-r from-red-50 to-green-50 border-0">
            <CardContent className="p-8">
              <div className="space-y-6">
                <div className="flex justify-between text-sm font-medium">
                  <span className="text-red-600">{question.leftLabel}</span>
                  <span className="text-green-600">{question.rightLabel}</span>
                </div>
                
                <Slider
                  value={[value || 0]}
                  onValueChange={handleSliderChange}
                  min={-100}
                  max={100}
                  step={5}
                  className="w-full"
                  data-testid="energy-slider"
                />
                
                <div className="text-center">
                  <div className="inline-flex items-center space-x-2 bg-background px-4 py-2 rounded-lg border">
                    <span className="text-sm text-muted-foreground">Текущее значение:</span>
                    <span className="text-lg font-bold text-foreground" data-testid="energy-value">
                      {value !== undefined ? (value > 0 ? `+${value}` : value.toString()) : "0"}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-5 gap-2 text-xs text-center">
                  <div>
                    <div className="w-3 h-3 bg-red-500 rounded-full mx-auto mb-1" />
                    <span className="text-red-600">Сильно истощает</span>
                  </div>
                  <div>
                    <div className="w-3 h-3 bg-orange-500 rounded-full mx-auto mb-1" />
                    <span className="text-orange-600">Истощает</span>
                  </div>
                  <div>
                    <div className="w-3 h-3 bg-gray-500 rounded-full mx-auto mb-1" />
                    <span className="text-gray-600">Нейтрально</span>
                  </div>
                  <div>
                    <div className="w-3 h-3 bg-green-500 rounded-full mx-auto mb-1" />
                    <span className="text-green-600">Заряжает</span>
                  </div>
                  <div>
                    <div className="w-3 h-3 bg-emerald-500 rounded-full mx-auto mb-1" />
                    <span className="text-emerald-600">Сильно заряжает</span>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
