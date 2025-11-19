/**
 * Responsive Breakpoint Hook - Clean implementation
 */

import { useState, useEffect, useMemo, useCallback } from 'react';

// Breakpoint definitions
const BREAKPOINTS = [
  { name: "desktop", width: 1200, height: 675, gap: 20, toolbarHeight: 130 },
  { name: "laptop", width: 1024, height: 576, gap: 18, toolbarHeight: 120 },
  { name: "popL", width: 800, height: 450, gap: 15, toolbarHeight: 100 },
  { name: "popS", width: 400, height: 225, gap: 8, toolbarHeight: 80 },
  { name: "mobileL", width: 425, height: 812, gap: 12, toolbarHeight: 100 },
  { name: "mobileM", width: 375, height: 667, gap: 10, toolbarHeight: 90 },
  { name: "mobileS", width: 320, height: 568, gap: 8, toolbarHeight: 80 },
];

export const useResponsive = () => {
  const [breakpoint, setBreakpoint] = useState(BREAKPOINTS[2]); // Default to popL
  const [isPortrait, setIsPortrait] = useState(false);
  const [screenSize, setScreenSize] = useState({ width: 800, height: 600 });

  // Update breakpoint and orientation
  const updateBreakpoint = useCallback(() => {
    if (typeof window === 'undefined') return;

    const width = window.innerWidth;
    const height = window.innerHeight;
    const isPortraitMode = height > width;

    // Find best breakpoint
    const bestBreakpoint = BREAKPOINTS.find(bp =>
      (isPortraitMode ? height >= bp.height : width >= bp.width)
    ) || BREAKPOINTS[BREAKPOINTS.length - 1];

    setBreakpoint(bestBreakpoint);
    setIsPortrait(isPortraitMode);
    setScreenSize({ width, height });
  }, []);

  // Set up resize listener
  useEffect(() => {
    updateBreakpoint();
    window.addEventListener('resize', updateBreakpoint);
    return () => window.removeEventListener('resize', updateBreakpoint);
  }, [updateBreakpoint]);

  // Calculate game dimensions
  const gameDimensions = useMemo(() => {
    const gameWidth = isPortrait ? breakpoint.height : breakpoint.width;
    const gameHeight = isPortrait ? breakpoint.width : breakpoint.height;

    // Calculate available space
    const availableWidth = window.innerWidth - 20;
    const availableHeight = window.innerHeight - breakpoint.toolbarHeight - 20;

    // Calculate scale to fit
    const scaleX = availableWidth / gameWidth;
    const scaleY = availableHeight / gameHeight;
    const scale = Math.min(scaleX, scaleY, 1);

    // Calculate display dimensions
    const displayWidth = gameWidth * scale;
    const displayHeight = gameHeight * scale;

    return {
      gameWidth,
      gameHeight,
      displayWidth,
      displayHeight,
      scale,
    };
  }, [breakpoint, isPortrait]);

  // Check if mobile
  const isMobile = useMemo(() => {
    return breakpoint.name.includes('mobile');
  }, [breakpoint.name]);

  // Check if small screen
  const isSmallScreen = useMemo(() => {
    return window.innerWidth <= 425 && window.innerHeight <= 812;
  }, []);

  return {
    // Breakpoint info
    breakpoint,
    breakpointName: breakpoint.name,
    isPortrait,
    isMobile,
    isSmallScreen,

    // Screen dimensions
    screenWidth: screenSize.width,
    screenHeight: screenSize.height,

    // Game dimensions
    gameDimensions,
    gap: breakpoint.gap,
    toolbarHeight: breakpoint.toolbarHeight,

    // Responsive utilities
    getResponsiveValue: (values) => {
      // values can be an object with breakpoint keys, or an array
      if (typeof values === 'object' && !Array.isArray(values)) {
        return values[breakpoint.name] || values.default;
      }
      if (Array.isArray(values)) {
        const index = BREAKPOINTS.indexOf(breakpoint);
        return values[index] || values[values.length - 1];
      }
      return values;
    },
  };
};

export default useResponsive;