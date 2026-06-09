import { useEffect, useRef } from 'react';

export function useGameLoop(callback) {
  const requestRef = useRef();
  const startTimeRef = useRef(Date.now());

  useEffect(() => {
    const animate = () => {
      const elapsed = (Date.now() - startTimeRef.current) / 1000;
      callback(elapsed);
      requestRef.current = requestAnimationFrame(animate);
    };

    requestRef.current = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(requestRef.current);
  }, [callback]);
}
