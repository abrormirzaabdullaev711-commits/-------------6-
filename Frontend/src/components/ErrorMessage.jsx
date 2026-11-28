import { AlertTriangle, RefreshCw } from 'lucide-react';

export default function ErrorMessage({
  title = 'Unable to load content',
  message = 'Something went wrong while communicating with the server.',
  onRetry,
}) {
  return (
    <div
      role="alert"
      className="flex flex-col items-center justify-center rounded-2xl border border-rose-500/30 bg-rose-950/20 px-6 py-10 text-center"
    >
      <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-rose-500/15 text-rose-400">
        <AlertTriangle className="h-6 w-6" />
      </div>
      <h3 className="text-base font-semibold text-rose-100">{title}</h3>
      <p className="mt-1.5 max-w-md text-sm text-rose-200/80">{message}</p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="mt-5 inline-flex items-center gap-2 rounded-xl bg-rose-500/20 px-4 py-2 text-sm font-medium text-rose-100 ring-1 ring-rose-500/40 transition hover:bg-rose-500/30 cursor-pointer"
        >
          <RefreshCw className="h-4 w-4" />
          Try Again
        </button>
      )}
    </div>
  );
}
