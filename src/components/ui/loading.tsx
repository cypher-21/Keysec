"use client";

import { cn } from "@/lib/utils";
import { motion } from "framer-motion";

interface SkeletonProps extends React.HTMLAttributes<HTMLDivElement> {
  lines?: number;
  variant?: "text" | "card" | "button" | "input" | "circular";
}

export function Skeleton({ className, lines = 1, variant = "text", ...props }: SkeletonProps) {
  const baseClasses = "animate-shimmer bg-gradient-to-r from-muted via-muted/50 to-muted bg-[length:200%_100%] rounded-md";
  
  const variants = {
    text: "h-4 w-full",
    card: "h-24 w-full",
    button: "h-10 w-24",
    input: "h-10 w-full",
    circular: "h-10 w-10 rounded-full",
  };

  if (lines > 1) {
    return (
      <div className="space-y-2">
        {Array.from({ length: lines }).map((_, i) => (
          <div
            key={i}
            className={cn(
              baseClasses,
              variants[variant],
              i === lines - 1 && variant === "text" && "w-3/4", // Last line shorter
              className
            )}
            {...props}
          />
        ))}
      </div>
    );
  }

  return (
    <div
      className={cn(baseClasses, variants[variant], className)}
      {...props}
    />
  );
}

interface LoadingSpinnerProps {
  size?: "sm" | "md" | "lg";
  variant?: "default" | "dots" | "pulse";
}

export function LoadingSpinner({ size = "md", variant = "default" }: LoadingSpinnerProps) {
  const sizes = {
    sm: "h-4 w-4",
    md: "h-6 w-6",
    lg: "h-8 w-8",
  };

  if (variant === "dots") {
    return (
      <div className="flex space-x-1">
        {[0, 1, 2].map((i) => (
          <motion.div
            key={i}
            className={cn("bg-primary rounded-full", {
              "h-2 w-2": size === "sm",
              "h-3 w-3": size === "md",
              "h-4 w-4": size === "lg",
            })}
            animate={{
              scale: [1, 1.2, 1],
              opacity: [0.5, 1, 0.5],
            }}
            transition={{
              duration: 1,
              repeat: Infinity,
              delay: i * 0.2,
            }}
          />
        ))}
      </div>
    );
  }

  if (variant === "pulse") {
    return (
      <motion.div
        className={cn("bg-primary rounded-full", sizes[size])}
        animate={{
          scale: [1, 1.2, 1],
          opacity: [0.5, 1, 0.5],
        }}
        transition={{
          duration: 1.5,
          repeat: Infinity,
        }}
      />
    );
  }

  return (
    <motion.div
      className={cn("border-2 border-muted border-t-primary rounded-full", sizes[size])}
      animate={{ rotate: 360 }}
      transition={{
        duration: 1,
        repeat: Infinity,
        ease: "linear",
      }}
    />
  );
}

interface ProgressBarProps {
  progress: number;
  variant?: "default" | "success" | "warning" | "error";
  showPercentage?: boolean;
  size?: "sm" | "md" | "lg";
}

export function ProgressBar({ 
  progress, 
  variant = "default", 
  showPercentage = false,
  size = "md" 
}: ProgressBarProps) {
  const variants = {
    default: "bg-primary",
    success: "bg-success",
    warning: "bg-warning",
    error: "bg-destructive",
  };

  const sizes = {
    sm: "h-1",
    md: "h-2",
    lg: "h-3",
  };

  return (
    <div className="w-full space-y-1">
      <div className={cn("w-full bg-muted rounded-full overflow-hidden", sizes[size])}>
        <motion.div
          className={cn("h-full rounded-full", variants[variant])}
          initial={{ width: 0 }}
          animate={{ width: `${Math.min(100, Math.max(0, progress))}%` }}
          transition={{ duration: 0.5, ease: "easeOut" }}
        />
      </div>
      {showPercentage && (
        <div className="text-xs text-muted-foreground text-right">
          {Math.round(progress)}%
        </div>
      )}
    </div>
  );
}

interface LoadingOverlayProps {
  isLoading: boolean;
  message?: string;
  children: React.ReactNode;
}

export function LoadingOverlay({ isLoading, message, children }: LoadingOverlayProps) {
  return (
    <div className="relative">
      {children}
      {isLoading && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="absolute inset-0 bg-background/80 backdrop-blur-sm flex items-center justify-center z-50 rounded-md"
        >
          <div className="flex flex-col items-center space-y-4">
            <LoadingSpinner size="lg" />
            {message && (
              <p className="text-sm text-muted-foreground">{message}</p>
            )}
          </div>
        </motion.div>
      )}
    </div>
  );
}

// Skeleton components for specific use cases
export const ToolSkeleton = () => (
  <div className="space-y-4 p-4">
    <Skeleton variant="text" className="h-6 w-48" />
    <Skeleton variant="text" lines={2} />
    <Skeleton variant="input" />
    <Skeleton variant="button" />
  </div>
);

export const SidebarSkeleton = () => (
  <div className="space-y-4 p-4">
    <Skeleton variant="text" className="h-8 w-32" />
    <div className="space-y-2">
      {Array.from({ length: 5 }).map((_, i) => (
        <div key={i} className="space-y-2">
          <Skeleton variant="text" className="h-5 w-40" />
          <div className="ml-4 space-y-1">
            <Skeleton variant="text" className="h-4 w-32" />
            <Skeleton variant="text" className="h-4 w-28" />
          </div>
        </div>
      ))}
    </div>
  </div>
);

export const MagicBarSkeleton = () => (
  <div className="space-y-4 p-6">
    <div className="space-y-2">
      <Skeleton variant="text" className="h-6 w-32" />
      <Skeleton variant="text" className="h-4 w-64" />
    </div>
    <Skeleton variant="input" className="h-24" />
    <div className="space-y-2">
      <Skeleton variant="text" className="h-4 w-40" />
      <Skeleton variant="card" />
      <Skeleton variant="card" />
    </div>
  </div>
);