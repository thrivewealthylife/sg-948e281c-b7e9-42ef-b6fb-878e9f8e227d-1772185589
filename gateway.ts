/**
 * VERCEL AI GATEWAY CONFIGURATION
 * 
 * Centralized configuration for Vercel AI Gateway.
 * Change model settings here instead of scattered across endpoints.
 * 
 * Usage:
 *   import { gatewayConfig } from './gateway';
 *   const model = gatewayConfig.getModel();
 */

import { openai } from "@ai-sdk/openai";

export interface GatewayModelConfig {
  // Model identifier
  model: string;
  
  // Default parameters
  temperature: number;
  maxTokens: number;
  
  // Provider settings
  provider: "openai";
}

/**
 * MAIN CONFIGURATION - CHANGE MODELS HERE
 */
const GATEWAY_CONFIG: GatewayModelConfig = {
  // 🎯 CHANGE MODEL HERE - Using real model that works with your OpenAI API key
  model: "gpt-4o-mini", // Fast, affordable, good quality
  
  // Default chat parameters
  temperature: 0.7,
  maxTokens: 800,
  
  // Provider
  provider: "openai",
};

/**
 * Available Models
 * Reference for easy switching - ONLY REAL MODELS
 */
export const AVAILABLE_MODELS = {
  // Fast & Cheap
  TURBO: "gpt-3.5-turbo",
  
  // Best Balance (RECOMMENDED)
  GPT4O_MINI: "gpt-4o-mini",
  
  // Standard Quality
  GPT4: "gpt-4",
  GPT4_TURBO: "gpt-4-turbo",
  
  // Latest & Best (expensive)
  GPT4O: "gpt-4o",
  
  // Realtime (for voice)
  GPT4O_REALTIME: "gpt-4o-realtime-preview-2024-12-17",
} as const;

/**
 * Gateway Configuration Singleton
 */
export class GatewayConfig {
  private config: GatewayModelConfig;
  
  constructor() {
    this.config = { ...GATEWAY_CONFIG };
  }
  
  /**
   * Get configured AI model instance
   * This is what endpoints should use
   */
  getModel(customModel?: string) {
    const modelName = customModel || this.config.model;
    
    console.log(`[Gateway] 🎯 Using model: ${modelName}`);
    console.log(`[Gateway] 🔧 Gateway enabled: ${this.isGatewayEnabled()}`);
    
    // Vercel AI SDK will use direct OpenAI if gateway is disabled
    // or route through AI Gateway if VERCEL_AI_GATEWAY_ENABLED=true
    return openai(modelName);
  }
  
  /**
   * Get default chat parameters
   */
  getChatDefaults() {
    return {
      temperature: this.config.temperature,
      maxTokens: this.config.maxTokens,
    };
  }
  
  /**
   * Get current model name
   */
  getCurrentModel(): string {
    return this.config.model;
  }
  
  /**
   * Set model dynamically (for testing)
   */
  setModel(model: string) {
    console.log(`[Gateway] 🔄 Model changed: ${this.config.model} → ${model}`);
    this.config.model = model;
  }
  
  /**
   * Update chat parameters
   */
  updateDefaults(params: Partial<Pick<GatewayModelConfig, 'temperature' | 'maxTokens'>>) {
    this.config = { ...this.config, ...params };
    console.log(`[Gateway] ⚙️ Config updated:`, params);
  }
  
  /**
   * Verify AI Gateway is enabled
   */
  isGatewayEnabled(): boolean {
    return process.env.VERCEL_AI_GATEWAY_ENABLED === "true";
  }
  
  /**
   * Get gateway status
   */
  getStatus() {
    return {
      enabled: this.isGatewayEnabled(),
      model: this.config.model,
      provider: this.config.provider,
      hasApiKey: !!process.env.AI_GATEWAY_API_KEY,
    };
  }
}

// Export singleton instance
export const gatewayConfig = new GatewayConfig();

// Export default for convenient imports
export default gatewayConfig;

/**
 * QUICK MODEL SWITCHING
 * 
 * To change the model, update GATEWAY_CONFIG.model above to one of:
 * 
 * - "gpt-3.5-turbo"     (Fast, cheap, good for most uses)
 * - "gpt-4o-mini"       (Better quality, still fast)
 * - "gpt-4o"            (Best quality, slower)
 * - "gpt-4-turbo"       (Good balance)
 * - "gpt-4"             (Original GPT-4)
 * 
 * Or use: gatewayConfig.setModel(AVAILABLE_MODELS.GPT4O_MINI)
 */