import { useEffect, useRef, useState } from 'react';

// Measures the box that holds a chart, so the chart can be drawn at its real size.
// The chart then keeps readable text on a phone and does not grow huge on a wide screen.
//   const [boxRef, width] = useChartWidth();
//   <div ref={boxRef}> ... <svg width={width} height={...} /> </div>
export default function useChartWidth(max = 860, min = 280) {
  const ref = useRef(null);
  const [width, setWidth] = useState(max);

  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const update = () => {
      const w = Math.round(el.getBoundingClientRect().width);
      if (!w) return;
      setWidth(Math.min(max, Math.max(min, w)));
    };
    update();
    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', update);
      return () => window.removeEventListener('resize', update);
    }
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [max, min]);

  return [ref, width];
}
