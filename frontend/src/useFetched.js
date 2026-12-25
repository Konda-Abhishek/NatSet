import { useEffect, useState } from "react";
import { apiFetch } from "./api";

// Loads `path` and keeps the result. Waits while `path` is empty.
export function useFetched(path) {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!path) return;
    let stale = false;
    apiFetch(path).then(
      (result) => !stale && setData(result),
      (failure) => !stale && setError(failure.message),
    );
    return () => {
      stale = true;
    };
  }, [path]);

  return { data, setData, error, setError };
}
