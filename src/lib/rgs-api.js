/**
 * RGS API Wrapper Class - Following reference code patterns
 */

class RGSAPI {
  constructor(baseUrl) {
    this.baseUrl = baseUrl.replace(/\/$/, "");
  }

  async authenticate(sessionID, isSocial = false) {
    try {
      const requestBody = { sessionID: sessionID };
      if (isSocial) {
        requestBody.socialCasino = true;
      }

      const response = await fetch(`${this.baseUrl}/wallet/authenticate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(requestBody),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(
          `Authentication failed: ${errorData.error || "Unknown error"}`
        );
      }

      return await response.json();
    } catch (error) {
      console.error('RGS Authentication error:', error);
      throw error;
    }
  }

  async getBalance(sessionID) {
    try {
      const response = await fetch(`${this.baseUrl}/wallet/balance`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionID: sessionID }),
      });

      if (!response.ok) {
        throw new Error("Failed to get balance");
      }

      return await response.json();
    } catch (error) {
      console.error('RGS Balance error:', error);
      throw error;
    }
  }

  async play(sessionID, amount, mode) {
    try {
      const response = await fetch(`${this.baseUrl}/wallet/play`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionID: sessionID,
          amount: amount,
          mode: mode.toUpperCase(),
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(`Play failed: ${errorData.error || "Unknown error"}`);
      }

      return await response.json();
    } catch (error) {
      console.error('RGS Play error:', error);
      throw error;
    }
  }

  async endRound(sessionID) {
    try {
      const response = await fetch(`${this.baseUrl}/wallet/end-round`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionID: sessionID }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(
          `End round failed: ${errorData.error || "Unknown error"}`
        );
      }

      return await response.json();
    } catch (error) {
      console.error('RGS End Round error:', error);
      throw error;
    }
  }
}

export default RGSAPI;