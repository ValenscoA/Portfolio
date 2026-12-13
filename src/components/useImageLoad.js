import { useCallback, useState } from 'react';

// Each preview frame has a fixed source for the lifetime of its component.
export function useImageLoad() {
  const [state, setState] = useState('loading');
  const ref = useCallback((image) => {
    // A cached image can finish before React attaches the event handlers.
    if (image?.complete) setState(image.naturalWidth ? 'ready' : 'failed');
  }, []);

  return {
    ready: state === 'ready',
    failed: state === 'failed',
    imageProps: {
      ref,
      'data-image-state': state,
      onLoad: () => setState('ready'),
      onError: () => setState('failed'),
    },
  };
}
