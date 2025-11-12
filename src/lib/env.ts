
    export function getEnv(key: string, fallbacks: string[] = [], defaultValue?: string): string | undefined {
      const val = process.env[key];
      if (typeof val === "string" && val !== "") return val;
      for (const fb of fallbacks) {
        const v = process.env[fb];
        if (typeof v === "string" && v !== "") return v;
      }
      return defaultValue;
    }

    export function envMasterAdminEmail(): string | undefined {
      return getEnv("MASTER_ADMIN_EMAIL", ["MASTERADMINEMAIL"], "maf@thrivewealthylife.com");
    }

    export function envMasterAdminPassword(): string | undefined {
      return getEnv("MASTER_ADMIN_PASSWORD", ["MASTERADMINPASSWORD"], "");
    }

    export function envPublicMasterAdminEmail(): string | undefined {
      return getEnv("NEXT_PUBLIC_MASTER_ADMIN_EMAIL", ["NEXTPUBLICMASTERADMINEMAIL"], "maf@thrivewealthylife.com");
    }
  