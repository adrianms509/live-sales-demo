import { ManagedIdentityCredential, ClientSecretCredential } from '@azure/identity';
import { config } from '../config/index.js';

class AuthService {
  constructor() {
    this.credential = this.createCredential();
    this.cachedToken = { token: '', expiresOn: 0 };
  }

  createCredential() {
    const { tenantId, clientId, clientSecret } = config.azure;

    if (tenantId && clientId && clientSecret) {
      console.log('🔑 Using ClientSecretCredential for local development');
      return new ClientSecretCredential(tenantId, clientId, clientSecret);
    }
    
    if (clientId) {
      console.log('🔑 Using ManagedIdentityCredential for Azure hosting');
      return new ManagedIdentityCredential(clientId);
    }
    
    throw new Error('Missing Azure AD configuration. Set AZURE_TENANT_ID, AZURE_CLIENT_ID, and AZURE_CLIENT_SECRET for local development.');
  }

  async getBearerToken() {
    const now = Date.now();
    
    // Return cached token if still valid (with buffer)
    if (this.cachedToken.token && now < this.cachedToken.expiresOn - config.cache.tokenBufferMs) {
      return this.cachedToken.token;
    }
    
    try {
      const token = await this.credential.getToken(config.azure.kustoScope);
      
      if (!token) {
        throw new Error('Failed to acquire Azure AD token for Kusto');
      }
      
      this.cachedToken = {
        token: token.token,
        expiresOn: token.expiresOnTimestamp,
      };
      
      console.log('🔄 Token refreshed, expires at:', new Date(token.expiresOnTimestamp));
      return this.cachedToken.token;
      
    } catch (error) {
      console.error('❌ Token acquisition failed:', error.message);
      throw new Error(`Authentication failed: ${error.message}`);
    }
  }

  // Clear cached token (useful for testing or manual refresh)
  clearTokenCache() {
    this.cachedToken = { token: '', expiresOn: 0 };
    console.log('🗑️ Token cache cleared');
  }
}

// Singleton instance
export const authService = new AuthService();
