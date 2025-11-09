import api from './axios';

/**
 * Health check utility to monitor server connection
 */
export class HealthChecker {
  private intervalId: NodeJS.Timeout | null = null;
  private isChecking = false;
  private failureCount = 0;
  private readonly MAX_FAILURES = 3;
  private readonly CHECK_INTERVAL = 60000; // 1 minute

  /**
   * Start periodic health checks
   */
  start() {
    if (this.isChecking) return;
    
    this.isChecking = true;
    console.log('🏥 Health checker started');

    // Initial check
    this.check();

    // Periodic checks
    this.intervalId = setInterval(() => {
      this.check();
    }, this.CHECK_INTERVAL);
  }

  /**
   * Stop health checks
   */
  stop() {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
    this.isChecking = false;
    console.log('🏥 Health checker stopped');
  }

  /**
   * Perform a single health check
   */
  private async check() {
    try {
      const response = await api.get('/health', {
        timeout: 5000, // 5 second timeout for health check
      });

      if (response.data?.success) {
        // Reset failure count on success
        if (this.failureCount > 0) {
          console.log('✅ Server connection restored');
          this.failureCount = 0;
        }
      }
    } catch (error) {
      this.failureCount++;
      console.warn(`⚠️ Health check failed (${this.failureCount}/${this.MAX_FAILURES})`);

      // If too many failures, warn user
      if (this.failureCount >= this.MAX_FAILURES) {
        console.error('❌ Server appears to be down. Please check connection.');
        // You can trigger a toast notification here
        // Don't reset failureCount - keep counting
      }
    }
  }

  /**
   * Manual health check - returns true if server is reachable
   */
  async checkNow(): Promise<boolean> {
    try {
      const response = await api.get('/health', { timeout: 5000 });
      return response.data?.success === true;
    } catch (error) {
      return false;
    }
  }
}

// Export singleton instance
export const healthChecker = new HealthChecker();
