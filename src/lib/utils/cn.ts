import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function getScoreTone(score: number): "high" | "mid" | "low" {
  if (score >= 80) return "high";
  if (score >= 55) return "mid";
  return "low";
}
