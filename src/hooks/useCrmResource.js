import { useEffect, useRef, useState } from "react";
import { emitToast } from "../toast/toastEvents";

export function useCrmResourceState(loader, fallback, refreshKey = 0) {
  const fallbackRef = useRef(fallback);
  const [state, setState] = useState({ data: fallback, status: "loading" });

  useEffect(() => {
    let active = true;

    loader()
      .then((payload) => {
        if (active) {
          setState({ data: payload, status: "ready" });
        }
      })
      .catch((error) => {
        if (active) {
          setState({ data: fallbackRef.current, status: "error" });
          if (!error.toastShown) {
            emitToast(error.message || "Unable to load data.");
          }
        }
      });

    return () => {
      active = false;
    };
  }, [loader, refreshKey]);

  return state;
}

function useCrmResource(loader, fallback, refreshKey) {
  return useCrmResourceState(loader, fallback, refreshKey).data;
}

export default useCrmResource;
