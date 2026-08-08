import { Zap } from "lucide-react";

interface LogoProps {
  size?: "sm" | "md" | "lg";
  className?: string;
}

export function Logo({ size = "md", className = "" }: LogoProps) {
  const sizeClasses = {
    sm: "w-6 h-6",
    md: "w-8 h-8",
    lg: "w-12 h-12"
  };

  const textSizeClasses = {
    sm: "text-lg",
    md: "text-xl",
    lg: "text-2xl"
  };

  return (
    <div className={`flex items-center space-x-2 ${className}`}>
      <div className={`bg-gradient-to-r from-primary to-secondary rounded-lg flex items-center justify-center ${sizeClasses[size]}`}>
        <Zap className="text-white" size={size === "sm" ? 14 : size === "md" ? 16 : 20} />
      </div>
      <span className={`font-bold text-foreground ${textSizeClasses[size]}`}>
        Flicker
      </span>
    </div>
  );
}
