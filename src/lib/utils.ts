import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export const DEFAULT_CARD_GRID = "grid grid-cols-2 lg:grid-cols-4 gap-6"
export const DEFAULT_CAROUSEL_ITEM_BASIS = "basis-1/2 lg:basis-1/4"