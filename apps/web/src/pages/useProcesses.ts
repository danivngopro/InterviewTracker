import { useEffect, useState } from "react";
import { apiClient } from "../api/client";
import type { InterviewProcess } from "../types/domain";

export function useProcesses() {
  const [processes, setProcesses] = useState<InterviewProcess[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let mounted = true;
    apiClient
      .listProcesses()
      .then((loaded) => {
        if (mounted) setProcesses(loaded);
      })
      .catch(() => {
        if (mounted) setError("Could not load interview processes.");
      })
      .finally(() => {
        if (mounted) setIsLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, []);

  return { processes, isLoading, error };
}
