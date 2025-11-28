export const preloadService = {
  async preloadCriticalData(userId: string) {
    if (!userId) return;

    const preloadPromises = [];

    if (typeof window !== "undefined") {
      try {
        const { profileService } = await import("@/services/profileService");
        preloadPromises.push(
          profileService.getUserProfile(userId).catch(() => null)
        );
      } catch {
        // Ignore import errors
      }

      try {
        const { progressService } = await import("@/services/progressService");
        preloadPromises.push(
          progressService.getUserProgress(userId).catch(() => null)
        );
      } catch {
        // Ignore import errors
      }
    }

    await Promise.allSettled(preloadPromises);
  },

  prefetchRoute(path: string) {
    if (typeof window === "undefined") return;
    
    const link = document.createElement("link");
    link.rel = "prefetch";
    link.href = path;
    document.head.appendChild(link);
  }
};
