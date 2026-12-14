import { useEffect } from "react";
import { useDispatch } from "react-redux";
import { fetchJackpots } from "./CasinoActions";

export const JackpotData = () => {
  const dispatch = useDispatch();
  useEffect(() => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    dispatch(fetchJackpots() as any);
    const interval = setInterval(
      () => {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        dispatch(fetchJackpots() as any);
      },
      5 * 60 * 1000,
    );

    return () => {
      clearInterval(interval);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return <></>;
};
