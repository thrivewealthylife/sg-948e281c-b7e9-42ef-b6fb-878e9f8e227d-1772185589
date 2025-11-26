import { useEffect } from "react";
import { useRouter } from "next/router";

export default function TodayPage() {
  const router = useRouter();

  useEffect(() => {
    // Redirect to homepage - today page is deprecated
    router.replace("/");
  }, [router]);

  return null;
}
