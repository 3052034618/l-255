let toastContainer: HTMLDivElement | null = null;

function ensureContainer() {
  if (!toastContainer) {
    toastContainer = document.createElement('div');
    toastContainer.className = 'fixed top-4 right-4 z-[9999] flex flex-col gap-2 pointer-events-none';
    document.body.appendChild(toastContainer);
  }
  return toastContainer;
}

export interface ToastOptions {
  type?: 'success' | 'error' | 'warning' | 'info';
  duration?: number;
}

const TYPE_STYLES: Record<string, string> = {
  success: 'bg-emerald-500/90 border-emerald-400/50 text-white',
  error: 'bg-red-500/90 border-red-400/50 text-white',
  warning: 'bg-amber-500/90 border-amber-400/50 text-white',
  info: 'bg-blue-500/90 border-blue-400/50 text-white',
};

export function Toast(message: string, options: ToastOptions = {}) {
  const { type = 'info', duration = 3000 } = options;
  const container = ensureContainer();

  const toastEl = document.createElement('div');
  toastEl.className = `pointer-events-auto px-4 py-3 rounded-xl border backdrop-blur-md shadow-xl text-sm font-medium animate-fade-in-up max-w-sm ${TYPE_STYLES[type]}`;
  toastEl.textContent = message;

  container.appendChild(toastEl);

  setTimeout(() => {
    toastEl.style.opacity = '0';
    toastEl.style.transform = 'translateX(20px)';
    toastEl.style.transition = 'all 0.3s ease';
    setTimeout(() => {
      toastEl.remove();
    }, 300);
  }, duration);
}

Toast.success = (msg: string) => Toast(msg, { type: 'success' });
Toast.error = (msg: string) => Toast(msg, { type: 'error' });
Toast.warning = (msg: string) => Toast(msg, { type: 'warning' });
Toast.info = (msg: string) => Toast(msg, { type: 'info' });

export default Toast;
