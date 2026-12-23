export type SystemHealthCheck = {
  name: string;
  status: string;
  description: string | null;
  durationMs: number;
};

export type SystemDashboard = {
  generatedAtUtc: string;
  overallStatus: string;
  application: {
    name: string;
    version: string;
    environment: string;
    runtime: string;
    operatingSystem: string;
    uptimeSeconds: number | null;
    swaggerEnabled: boolean;
  };
  health: {
    status: string;
    durationMs: number;
    checks: SystemHealthCheck[];
  };
  database: {
    provider: string;
    configured: boolean;
    server: string;
    database: string;
    authentication: string;
    status: string;
    latencyMs: number | null;
    description: string | null;
  };
  cache: {
    provider: string;
    mode: string;
    configured: boolean;
    endpoint: string | null;
    status: string;
    latencyMs: number | null;
    failureBehavior: string;
    description: string;
  };
  realtime: {
    hubPath: string;
    backplane: string;
    scaleOutEnabled: boolean;
    channelPrefix: string | null;
    status: string;
    description: string;
  };
  security: {
    authentication: string;
    accessTokenLifetimeMinutes: number;
    corsAllowedOrigins: string[];
    rateLimiting: {
      enabled: boolean;
      globalPermitLimit: number;
      globalWindowSeconds: number;
      authPermitLimit: number;
      authWindowSeconds: number;
    };
    httpsRedirectionEnabled: boolean;
    hstsEnabled: boolean;
    securityHeadersEnabled: boolean;
    forwardedHeaders: {
      knownProxies: string[];
      knownNetworks: string[];
    };
    dataProtection: {
      persistentKeyRing: boolean;
      keyStorage: string;
    };
    swaggerEnabled: boolean;
  };
  services: Array<{
    key: string;
    name: string;
    category: string;
    status: string;
    description: string;
  }>;
};
