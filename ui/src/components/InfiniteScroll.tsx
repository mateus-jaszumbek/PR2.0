'use client';
import { PropsWithChildren, useEffect, useRef, useState } from 'react';

import { Box, BoxProps, CircularProgress } from '@mui/material';

interface InfiniteScrollProps extends BoxProps {
  onFetch: () => Promise<unknown>;
}

const InfiniteScroll = (props: PropsWithChildren<InfiniteScrollProps>) => {
  const { children, onFetch, ...boxProps } = props;

  const [isLoading, setIsLoading] = useState(false);
  const ward = useRef<HTMLSpanElement | null>(null);

  useEffect(() => {
    const options = { rootMargin: '0px', threshold: 1.0 };

    const observer = new IntersectionObserver(async (entry) => {
      if (!entry[0].isIntersecting) return;

      setIsLoading(false);
      observer.disconnect();
      await onFetch();
      setIsLoading(true);
    }, options);

    if (ward.current) observer.observe(ward?.current);

    return () => observer.disconnect();
  }, [onFetch]);

  return (
    <Box {...boxProps}>
      {children}
      {!isLoading && (
        <CircularProgress
          size="30px"
          sx={{ margin: '12px auto 0 auto', display: 'flex' }}
        />
      )}
      <span ref={ward} data-testid="ward" className="ward"></span>
    </Box>
  );
};

export default InfiniteScroll;
