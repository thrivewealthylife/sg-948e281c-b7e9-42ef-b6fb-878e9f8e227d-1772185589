import { supabase } from "@/integrations/supabase/client";
import type {
  RealtimeChannel,
  RealtimePostgresChangesPayload,
} from "@supabase/supabase-js";

export type RealtimeEvent = "INSERT" | "UPDATE" | "DELETE" | "*";

export interface RealtimeSubscription {
  channel: RealtimeChannel;
  unsubscribe: () => void;
}

// CRITICAL FIX: Global subscription registry to prevent duplicates and enable cleanup
const activeSubscriptions = new Map<string, RealtimeChannel>();

export const realtimeService = {
  /**
   * Subscribe to table changes
   */
  subscribeToTable(
    table: string,
    callback: (payload: RealtimePostgresChangesPayload<{ [key: string]: any }>) => void,
    options: {
      event?: RealtimeEvent;
      filter?: string;
      schema?: string;
    } = {}
  ): RealtimeSubscription {
    const { event = "*", filter, schema = "public" } = options;

    // Create unique channel identifier
    const channelKey = `${table}-${event}-${filter || "all"}-${Date.now()}`;
    
    // Check if similar subscription already exists (prevent duplicates)
    const existingKey = Array.from(activeSubscriptions.keys()).find(key => 
      key.startsWith(`${table}-${event}-${filter || "all"}`)
    );
    
    if (existingKey) {
      console.warn(`[Realtime] Duplicate subscription prevented for ${table}`);
      const existingChannel = activeSubscriptions.get(existingKey)!;
      return {
        channel: existingChannel,
        unsubscribe: () => {
          console.log(`[Realtime] Unsubscribing from ${table}`);
          activeSubscriptions.delete(existingKey);
          supabase.removeChannel(existingChannel);
        },
      };
    }

    const channel = supabase.channel(channelKey);
    
    // Register in global map
    activeSubscriptions.set(channelKey, channel);

    // Use separate code paths for filtered vs unfiltered subscriptions to satisfy TypeScript
    if (filter) {
      channel
        .on(
          "postgres_changes" as any, // Force cast to bypass overload confusion
          {
            event,
            schema,
            table,
            filter,
          },
          callback
        )
        .subscribe((status, err) => {
          if (err) {
            console.error(`[Realtime] Subscription error for ${table}:`, err);
            activeSubscriptions.delete(channelKey);
            return;
          }
          console.log(`[Realtime] ${table} subscription status:`, status);
        });
    } else {
      channel
        .on(
          "postgres_changes" as any, // Force cast to bypass overload confusion
          {
            event,
            schema,
            table,
          },
          callback
        )
        .subscribe((status, err) => {
          if (err) {
            console.error(`[Realtime] Subscription error for ${table}:`, err);
            activeSubscriptions.delete(channelKey);
            return;
          }
          console.log(`[Realtime] ${table} subscription status:`, status);
        });
    }

    return {
      channel,
      unsubscribe: () => {
        console.log(`[Realtime] Unsubscribing from ${table}`);
        activeSubscriptions.delete(channelKey);
        supabase.removeChannel(channel);
      },
    };
  },

  /**
   * Subscribe to user-specific table changes
   */
  subscribeToUserTable(
    table: string,
    userId: string,
    callback: (payload: RealtimePostgresChangesPayload<{ [key: string]: any }>) => void,
    options: {
      event?: RealtimeEvent;
    } = {}
  ): RealtimeSubscription {
    return this.subscribeToTable(table, callback, {
      ...options,
      filter: `user_id=eq.${userId}`,
    });
  },

  /**
   * Subscribe to presence in a room
   */
  subscribeToPresence(
    roomName: string,
    callbacks: {
      onJoin?: (key: string, currentPresence: any, newPresence: any) => void;
      onLeave?: (key: string, currentPresence: any, leftPresence: any) => void;
      onSync?: () => void;
    }
  ): RealtimeSubscription {
    const channel = supabase.channel(roomName);

    channel
      .on("presence", { event: "sync" }, () => {
        callbacks.onSync?.();
      })
      .on("presence", { event: "join" }, ({ key, currentPresences, newPresences }) => {
        callbacks.onJoin?.(key, currentPresences, newPresences);
      })
      .on("presence", { event: "leave" }, ({ key, currentPresences, leftPresences }) => {
        callbacks.onLeave?.(key, currentPresences, leftPresences);
      })
      .subscribe();

    return {
      channel,
      unsubscribe: () => {
        supabase.removeChannel(channel);
      },
    };
  },

  /**
   * Track user presence
   */
  async trackPresence(
    channel: RealtimeChannel,
    userId: string,
    metadata: Record<string, any> = {}
  ) {
    await channel.track({
      user_id: userId,
      online_at: new Date().toISOString(),
      ...metadata,
    });
  },

  /**
   * Subscribe to broadcast messages
   */
  subscribeToBroadcast(
    channelName: string,
    event: string,
    callback: (payload: any) => void
  ): RealtimeSubscription {
    const channel = supabase.channel(channelName);

    channel
      .on("broadcast", { event }, ({ payload }) => {
        callback(payload);
      })
      .subscribe();

    return {
      channel,
      unsubscribe: () => {
        supabase.removeChannel(channel);
      },
    };
  },

  /**
   * Send a broadcast message
   */
  async sendBroadcast(
    channel: RealtimeChannel,
    event: string,
    payload: any
  ): Promise<"ok" | "timed out" | "error"> {
    try {
      return await channel.send({
        type: "broadcast",
        event,
        payload,
      });
    } catch (error) {
      console.error("[Realtime] Broadcast error:", error);
      return "error";
    }
  },

  /**
   * COMMON SUBSCRIPTIONS FOR THIS PROJECT
   */
  
  // Subscribe to AI coaching messages
  subscribeToCoachingMessages(
    userId: string,
    callback: (payload: RealtimePostgresChangesPayload<any>) => void
  ) {
    return this.subscribeToUserTable("ai_coaching_sessions", userId, callback, {
      event: "INSERT",
    });
  },

  // Subscribe to habit completions
  subscribeToHabitCompletions(
    userId: string,
    callback: (payload: RealtimePostgresChangesPayload<any>) => void
  ) {
    return this.subscribeToUserTable("habit_completions", userId, callback);
  },

  // Subscribe to gratitude entries
  subscribeToGratitudeEntries(
    userId: string,
    callback: (payload: RealtimePostgresChangesPayload<any>) => void
  ) {
    return this.subscribeToUserTable("gratitude_entries", userId, callback);
  },

  // Subscribe to journal entries
  subscribeToJournalEntries(
    userId: string,
    callback: (payload: RealtimePostgresChangesPayload<any>) => void
  ) {
    return this.subscribeToUserTable("journal_entries", userId, callback);
  },

  // Subscribe to vision board changes
  subscribeToVisionBoard(
    userId: string,
    callback: (payload: RealtimePostgresChangesPayload<any>) => void
  ) {
    return this.subscribeToUserTable("vision_boards", userId, callback);
  },

  // Subscribe to user progress updates
  subscribeToUserProgress(
    userId: string,
    callback: (payload: RealtimePostgresChangesPayload<any>) => void
  ) {
    return this.subscribeToUserTable("user_progress", userId, callback);
  },

  // Subscribe to profile updates
  subscribeToProfile(
    userId: string,
    callback: (payload: RealtimePostgresChangesPayload<any>) => void
  ) {
    return this.subscribeToTable("profiles", callback, {
      filter: `id=eq.${userId}`,
      event: "UPDATE",
    });
  },

  /**
   * Get current subscription stats for debugging
   */
  getSubscriptionStats() {
    return {
      activeCount: activeSubscriptions.size,
      channels: Array.from(activeSubscriptions.keys())
    };
  },
  
  /**
   * Cleanup all subscriptions (useful for logout or app cleanup)
   */
  cleanupAll() {
    console.log(`[Realtime] Cleaning up ${activeSubscriptions.size} subscriptions`);
    activeSubscriptions.forEach((channel, key) => {
      supabase.removeChannel(channel);
    });
    activeSubscriptions.clear();
  }
};
