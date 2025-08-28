/**
 * API Utility Functions
 * Robust API calling with retry logic and error handling
 */

import { getApiBaseUrl, discoverApiBaseUrl } from '../../core/platform/index';

export interface ApiError extends Error {
  status?: number;
  response?: Response;
}

export interface RetryOptions {
  maxRetries?: number;
  baseDelay?: number;
  maxDelay?: number;
}

/**
 * Robust fetch with retry logic
 */
export async function fetchWithRetry(
  url: string, 
  options: RequestInit = {}, 
  retryOptions: RetryOptions = {}
): Promise<Response> {
  // Always try to discover actual API server URL
  let baseUrl: string;
  try {
    baseUrl = await discoverApiBaseUrl();
    console.log(`🔍 Discovered API base URL: ${baseUrl}`);
  } catch (error) {
    console.warn('Failed to discover API server, using platform fallback:', error);
    baseUrl = getApiBaseUrl();
    console.log(`📋 Platform fallback URL: ${baseUrl}`);
    if (!baseUrl.includes('http')) {
      throw new Error('Unable to determine API server URL');
    }
  }
  
  const fullUrl = url.startsWith('http') ? url : `${baseUrl}${url}`;
  console.log(`🌐 Final API call URL: ${fullUrl}`);
  const { 
    maxRetries = 3, 
    baseDelay = 1000, 
    maxDelay = 5000 
  } = retryOptions;

  let lastError: Error;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      const response = await fetch(fullUrl, options);
      
      // Return successful responses immediately
      if (response.ok) {
        return response;
      }
      
      // For 4xx errors, don't retry (client errors)
      if (response.status >= 400 && response.status < 500) {
        const error = new Error(`HTTP ${response.status}: ${response.statusText}`) as ApiError;
        error.status = response.status;
        error.response = response;
        throw error;
      }
      
      // For 5xx errors, retry
      lastError = new Error(`HTTP ${response.status}: ${response.statusText}`);
      
    } catch (error) {
      lastError = error as Error;
      
      // Don't retry on network errors for the last attempt
      if (attempt === maxRetries) {
        throw lastError;
      }
    }
    
    // Calculate delay for next attempt (exponential backoff)
    if (attempt < maxRetries) {
      const delay = Math.min(baseDelay * Math.pow(2, attempt), maxDelay);
      console.log(`API call failed, retrying in ${delay}ms... (attempt ${attempt + 1}/${maxRetries})`);
      await new Promise(resolve => setTimeout(resolve, delay));
    }
  }
  
  throw lastError!;
}

/**
 * Safe JSON parsing with better error messages
 */
export async function safeJsonParse(response: Response): Promise<unknown> {
  const contentType = response.headers.get('content-type');
  if (!contentType || !contentType.includes('application/json')) {
    throw new Error(`Server returned non-JSON response (${contentType})`);
  }
  
  const text = await response.text();
  if (!text.trim()) {
    throw new Error('Server returned empty response');
  }
  
  try {
    return JSON.parse(text);
  } catch (error) {
    throw new Error(`Invalid JSON response: ${text.substring(0, 100)}...`);
  }
}

/**
 * Robust API call wrapper
 */
export async function apiCall<T = unknown>(
  url: string, 
  data?: unknown,
  options: RequestInit & { retryOptions?: RetryOptions } = {}
): Promise<T> {
  const { retryOptions, ...requestInit } = options;
  
  // Build request options
  const requestOptions: RequestInit = {
    headers: {
      'Content-Type': 'application/json',
      ...requestInit.headers
    },
    ...requestInit,
    method: requestInit.method || 'GET'
  };
  
  // Add body for non-GET requests
  if (data && requestOptions.method !== 'GET') {
    requestOptions.body = JSON.stringify(data);
  }
  
  console.log('🌐 API Call Details:', { url, method: requestOptions.method, data, hasBody: !!requestOptions.body });
  
  const response = await fetchWithRetry(url, requestOptions, retryOptions);
  console.log('📡 Response Status:', response.status, response.statusText);
  
  const result = await safeJsonParse(response);
  console.log('📋 Parsed Response:', result);
  
  // Handle application-level errors
  if (result && typeof result === 'object' && 'success' in result && result.success === false) {
    const errorMsg = 'error' in result && typeof result.error === 'string' ? result.error : 'API call failed';
    throw new Error(errorMsg);
  }
  
  return result as T;
}

/**
 * Health check utility
 */
export async function checkHealth(): Promise<boolean> {
  try {
    const baseUrl = getApiBaseUrl();
    const response = await fetch(`${baseUrl}/api/health`);
    const result = await response.json();
    return result.status === 'healthy';
  } catch (error) {
    console.warn('Health check failed:', error);
    return false;
  }
}