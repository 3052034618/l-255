import axios, {
  AxiosInstance,
  AxiosRequestConfig,
  AxiosResponse,
  InternalAxiosRequestConfig,
  AxiosError,
} from 'axios';

const TOKEN_KEY = 'greenland_auth_token';

export interface ApiResponse<T = any> {
  code: number;
  message: string;
  data: T;
  timestamp: string;
}

export interface ApiError {
  code: number;
  message: string;
  details?: any;
  originalError?: AxiosError;
}

class ApiClient {
  private instance: AxiosInstance;
  private token: string | null = null;
  private refreshTokenRequest: Promise<string> | null = null;

  constructor() {
    this.token = this.getStoredToken();

    this.instance = axios.create({
      baseURL: '/api',
      timeout: 15000,
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
    });

    this.setupRequestInterceptors();
    this.setupResponseInterceptors();
  }

  private getStoredToken(): string | null {
    try {
      return localStorage.getItem(TOKEN_KEY);
    } catch {
      return null;
    }
  }

  private setToken(token: string | null) {
    this.token = token;
    if (token) {
      try {
        localStorage.setItem(TOKEN_KEY, token);
      } catch {
      }
    } else {
      try {
        localStorage.removeItem(TOKEN_KEY);
      } catch {
      }
    }
  }

  private setupRequestInterceptors() {
    this.instance.interceptors.request.use(
      (config: InternalAxiosRequestConfig) => {
        if (!config.headers) {
          config.headers = {} as any;
        }

        const token = this.token || this.getStoredToken();
        if (token) {
          config.headers.Authorization = `Bearer ${token}`;
        }

        config.headers['X-Requested-With'] = 'XMLHttpRequest';
        config.headers['X-Timezone'] = Intl.DateTimeFormat().resolvedOptions().timeZone;

        if (config.params && typeof config.params === 'object') {
          Object.keys(config.params).forEach(key => {
            if (config.params[key] === undefined || config.params[key] === null || config.params[key] === '') {
              delete config.params[key];
            }
          });
        }

        return config;
      },
      (error: AxiosError) => {
        console.error('[Request Error]:', error.message);
        return Promise.reject(this.normalizeError(error));
      }
    );
  }

  private setupResponseInterceptors() {
    this.instance.interceptors.response.use(
      (response: AxiosResponse): any => {
        const { data, status } = response;

        if (status === 204) {
          return {
            code: 0,
            message: 'success',
            data: null,
            timestamp: new Date().toISOString(),
          };
        }

        if (data && typeof data === 'object' && 'code' in data) {
          const apiData = data as ApiResponse;

          if (apiData.code === 0 || apiData.code === 200) {
            return apiData;
          }

          if (apiData.code === 401 || apiData.code === 403) {
            this.handleAuthError(apiData.message);
            return Promise.reject(this.normalizeError(response, apiData));
          }

          return Promise.reject(this.normalizeError(response, apiData));
        }

        return Promise.resolve({
          code: 0,
          message: 'success',
          data: data,
          timestamp: new Date().toISOString(),
        } as ApiResponse);
      },
      (error: AxiosError) => {
        const status = error.response?.status;

        if (status === 401) {
          this.handleAuthError(error.response?.data as string || '登录已过期，请重新登录');
        } else if (status === 403) {
          this.dispatchApiEvent('forbidden', error.message);
        } else if (status === 429) {
          this.dispatchApiEvent('rate_limit', '请求过于频繁，请稍后再试');
        } else if (status && status >= 500) {
          this.dispatchApiEvent('server_error', '服务器错误，请稍后重试');
        }

        return Promise.reject(this.normalizeError(error));
      }
    );
  }

  private handleAuthError(message: string) {
    try {
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem('greenland_auth_user');
    } catch {
    }
    this.token = null;
    this.dispatchApiEvent('unauthorized', message);
  }

  private dispatchApiEvent(type: string, detail: any) {
    try {
      const event = new CustomEvent(`api:${type}`, { detail });
      window.dispatchEvent(event);
    } catch {
    }
  }

  private normalizeError(
    errorOrResponse: AxiosError | AxiosResponse,
    apiData?: ApiResponse
  ): ApiError {
    if ('isAxiosError' in errorOrResponse) {
      const error = errorOrResponse as AxiosError;
      const response = error.response;

      if (response && response.data && typeof response.data === 'object' && 'code' in (response.data as object)) {
        const data = response.data as ApiResponse;
        return {
          code: data.code,
          message: data.message || error.message,
          details: data.data,
          originalError: error,
        };
      }

      const status = response?.status || 0;
      const statusMessages: Record<number, string> = {
        0: '网络连接失败，请检查网络设置',
        400: '请求参数错误',
        401: '登录已过期，请重新登录',
        403: '没有权限访问该资源',
        404: '请求的资源不存在',
        405: '请求方法不允许',
        408: '请求超时，请稍后重试',
        422: '数据验证失败',
        429: '请求过于频繁，请稍后再试',
        500: '服务器内部错误',
        502: '网关错误',
        503: '服务暂不可用',
        504: '网关超时',
      };

      return {
        code: status || -1,
        message: statusMessages[status] || error.message || '请求失败',
        details: response?.data,
        originalError: error,
      };
    }

    const response = errorOrResponse as AxiosResponse;
    return {
      code: apiData?.code || response.status,
      message: apiData?.message || '请求失败',
      details: apiData?.data || response.data,
    };
  }

  private async request<T>(config: AxiosRequestConfig): Promise<ApiResponse<T>> {
    return this.instance.request(config) as Promise<ApiResponse<T>>;
  }

  async get<T = any>(url: string, params?: any, config?: AxiosRequestConfig): Promise<ApiResponse<T>> {
    return this.request<T>({ method: 'GET', url, params, ...config });
  }

  async post<T = any>(url: string, data?: any, config?: AxiosRequestConfig): Promise<ApiResponse<T>> {
    return this.request<T>({ method: 'POST', url, data, ...config });
  }

  async put<T = any>(url: string, data?: any, config?: AxiosRequestConfig): Promise<ApiResponse<T>> {
    return this.request<T>({ method: 'PUT', url, data, ...config });
  }

  async patch<T = any>(url: string, data?: any, config?: AxiosRequestConfig): Promise<ApiResponse<T>> {
    return this.request<T>({ method: 'PATCH', url, data, ...config });
  }

  async delete<T = any>(url: string, params?: any, config?: AxiosRequestConfig): Promise<ApiResponse<T>> {
    return this.request<T>({ method: 'DELETE', url, params, ...config });
  }

  async upload<T = any>(
    url: string,
    formData: FormData,
    onProgress?: (progress: number) => void,
    config?: AxiosRequestConfig
  ): Promise<ApiResponse<T>> {
    return this.request<T>({
      method: 'POST',
      url,
      data: formData,
      headers: {
        'Content-Type': 'multipart/form-data',
      },
      onUploadProgress: onProgress
        ? (progressEvent) => {
            const percentCompleted = progressEvent.total
              ? Math.round((progressEvent.loaded * 100) / progressEvent.total)
              : 0;
            onProgress(percentCompleted);
          }
        : undefined,
      ...config,
    });
  }

  download(url: string, filename?: string, params?: any): Promise<void> {
    return new Promise((resolve, reject) => {
      this.instance
        .get(url, {
          params,
          responseType: 'blob',
        })
        .then((response) => {
          const blob = new Blob([response.data]);
          const link = document.createElement('a');
          link.href = URL.createObjectURL(blob);
          link.download =
            filename ||
            (response.headers['content-disposition']?.match(/filename="?([^"]+)"?/)?.[1] || 'download');
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);
          URL.revokeObjectURL(link.href);
          resolve();
        })
        .catch((error) => reject(this.normalizeError(error)));
    });
  }

  setAuthToken(token: string) {
    this.setToken(token);
  }

  clearAuthToken() {
    this.setToken(null);
  }

  getInstance(): AxiosInstance {
    return this.instance;
  }

  static create(): ApiClient {
    return new ApiClient();
  }
}

export const api = new ApiClient();
export default api;

export const isApiError = (error: unknown): error is ApiError => {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    'message' in error
  );
};

export const getErrorMessage = (error: unknown, defaultMessage = '操作失败'): string => {
  if (isApiError(error)) {
    return error.message || defaultMessage;
  }
  if (error instanceof Error) {
    return error.message || defaultMessage;
  }
  return defaultMessage;
};

export interface PaginationParams {
  page?: number;
  pageSize?: number;
}

export interface PaginatedData<T> {
  list: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export type PaginatedResponse<T> = ApiResponse<PaginatedData<T>>;
