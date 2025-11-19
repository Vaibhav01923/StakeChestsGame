/**
 * RGS State Management Hook - Following reference code patterns
 */

import { useState, useEffect, useCallback } from 'react';
import RGSAPI from '../lib/rgs-api';
import {
  getRGSConfig,
  updateRGSConfig,
  getUrlParams,
  cleanRgsUrl,
  DisplayAmount,
  API_MULTIPLIER
} from '../lib/rgs-config';

export const useRGS = () => {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [balance, setBalance] = useState(0);
  const [currency, setCurrency] = useState('USD');
  const [isSocialCasino, setIsSocialCasino] = useState(false);
  const [betLevels, setBetLevels] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [currentRound, setCurrentRound] = useState(null);

  // Initialize RGS
  const initializeRGS = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);

      const urlParams = getUrlParams();

      if (!urlParams.sessionID || !urlParams.rgs_url) {
        throw new Error('Invalid game URL. Missing sessionID or rgs_url.');
      }

      const config = getRGSConfig();
      const rgsAPI = new RGSAPI(cleanRgsUrl(urlParams.rgs_url));

      // Update global configuration
      updateRGSConfig({
        sessionID: urlParams.sessionID,
        rgs_url: cleanRgsUrl(urlParams.rgs_url),
      });

      // Authenticate
      const authData = await rgsAPI.authenticate(urlParams.sessionID, urlParams.social);

      // Update configuration with auth data
      const newConfig = updateRGSConfig({
        authenticated: true,
        playerBalance: authData.balance.amount,
        currency: authData.balance.currency,
        gameConfig: authData.config,
        currentRound: authData.round,
        isSocialCasino: authData.config.jurisdiction?.socialCasino || false,
        disabledAutoplay: authData.config.jurisdiction?.disabledAutoplay || false,
        hasIncompleteRound: authData.round && authData.round.active === true,
        incompleteRoundData: authData.round || null,
      });

      // Update local state
      setIsAuthenticated(true);
      setBalance(authData.balance.amount);
      setCurrency(authData.balance.currency);
      setIsSocialCasino(newConfig.isSocialCasino);
      setBetLevels(authData.config?.betLevels || []);
      setCurrentRound(authData.round);

      // Expose RGS API globally for compatibility
      window.rgsAPI = rgsAPI;

      // Dispatch RGS authenticated event for other components
      window.dispatchEvent(
        new CustomEvent("rgsAuthenticated", {
          detail: {
            balance: authData.balance.amount,
            currency: authData.balance.currency,
            isSocialCasino: newConfig.isSocialCasino,
            gameConfig: authData.config,
            round: authData.round,
          },
        })
      );

      return authData;
    } catch (err) {
      setError(err.message);
      console.error('RGS Initialization failed:', err);
      throw err;
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Update balance
  const updateBalance = useCallback(async () => {
    try {
      const config = getRGSConfig();
      if (!config.sessionID || !config.rgs_url) {
        throw new Error('RGS not properly initialized');
      }

      const rgsAPI = new RGSAPI(config.rgs_url);
      const balanceData = await rgsAPI.getBalance(config.sessionID);

      const newBalance = balanceData.balance.amount;

      // Update global config
      updateRGSConfig({ playerBalance: newBalance });

      // Update local state
      setBalance(newBalance);

      // Dispatch balance update event
      window.dispatchEvent(
        new CustomEvent("balanceUpdated", {
          detail: { balance: newBalance },
        })
      );

      return newBalance;
    } catch (err) {
      setError(err.message);
      throw err;
    }
  }, []);

  // Place bet
  const placeBet = useCallback(async (amount, mode = 'base') => {
    try {
      const config = getRGSConfig();
      if (!config.sessionID || !config.rgs_url) {
        throw new Error('RGS not properly initialized');
      }

      const rgsAPI = new RGSAPI(config.rgs_url);

      // Convert amount to micro-units
      const microAmount = Math.round(amount * API_MULTIPLIER);

      const playData = await rgsAPI.play(config.sessionID, microAmount, mode);

      // Update current round
      setCurrentRound(playData.round);

      // Update balance after bet
      if (playData.balance) {
        const newBalance = playData.balance.amount;
        updateRGSConfig({ playerBalance: newBalance });
        setBalance(newBalance);

        window.dispatchEvent(
          new CustomEvent("balanceUpdated", {
            detail: { balance: newBalance },
          })
        );
      }

      return playData;
    } catch (err) {
      setError(err.message);
      throw err;
    }
  }, []);

  // End current round
  const endRound = useCallback(async () => {
    try {
      const config = getRGSConfig();
      if (!config.sessionID || !config.rgs_url) {
        throw new Error('RGS not properly initialized');
      }

      const rgsAPI = new RGSAPI(config.rgs_url);
      const endData = await rgsAPI.endRound(config.sessionID);

      // Update balance after round end
      if (endData.balance) {
        const newBalance = endData.balance.amount;
        updateRGSConfig({ playerBalance: newBalance });
        setBalance(newBalance);

        window.dispatchEvent(
          new CustomEvent("balanceUpdated", {
            detail: { balance: newBalance },
          })
        );
      }

      // Clear current round
      setCurrentRound(null);
      updateRGSConfig({ currentRound: null });

      return endData;
    } catch (err) {
      setError(err.message);
      throw err;
    }
  }, []);

  // Format balance for display
  const formatBalance = useCallback((amount = balance) => {
    return DisplayAmount(amount, currency);
  }, [balance, currency]);

  // Initialize on mount
  useEffect(() => {
    initializeRGS();
  }, [initializeRGS]);

  // Listen for balance updates from other sources
  useEffect(() => {
    const handleBalanceUpdate = (event) => {
      setBalance(event.detail.balance);
    };

    window.addEventListener('balanceUpdated', handleBalanceUpdate);
    return () => window.removeEventListener('balanceUpdated', handleBalanceUpdate);
  }, []);

  return {
    // State
    isAuthenticated,
    balance,
    currency,
    isSocialCasino,
    betLevels,
    isLoading,
    error,
    currentRound,

    // Actions
    initializeRGS,
    updateBalance,
    placeBet,
    endRound,

    // Utilities
    formatBalance,
    DisplayAmount,
  };
};

export default useRGS;