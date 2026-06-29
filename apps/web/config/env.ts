const requiredEnvVariables = ["NEXT_PUBLIC_API_URL"] as const;

type RequiredEnv = (typeof requiredEnvVariables)[number];

function getEnvVariable(key: RequiredEnv): string {
  const value = process.env[key];

  if (!value) {
    throw new Error(`Missing environment variable: ${key}`);
  }

  return value;
}

export const env = {
  apiUrl: getEnvVariable("NEXT_PUBLIC_API_URL"),
} as const;
