/** Device pixel ratio, capped so low-end phones don't render huge canvases. */
export const dpr = () => Math.min(window.devicePixelRatio || 1, 2.5);
