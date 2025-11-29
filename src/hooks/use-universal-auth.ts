
import { useContext } from "react";
import {
  UniversalAuthContext,
  UniversalAuthContextType,
} from "@/contexts/UniversalAuthContext";

export function useUniversalAuth(): UniversalAuthContextType {
  const context = useContext(UniversalAuthContext);
  if (context === undefined) {
    throw new Error("useUniversalAuth must be used within a UniversalAuthProvider");
  }
  return context;
}
