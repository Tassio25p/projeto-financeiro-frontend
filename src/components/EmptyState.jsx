import { FolderPlus } from 'lucide-react';

export default function EmptyState({
  icon: Icon = FolderPlus,
  title = 'Nenhum registro encontrado',
  description = 'Comece adicionando seu primeiro item para manter suas finanças organizadas.',
  actionLabel,
  onAction
}) {
  return (
    <div className="flex flex-col items-center justify-center p-8 md:p-12 text-center bg-white dark:bg-gray-800/80 rounded-2xl border border-dashed border-gray-200 dark:border-gray-700 my-4 shadow-sm">
      <div className="w-16 h-16 rounded-full bg-teal-50 dark:bg-teal-900/30 flex items-center justify-center text-teal-600 dark:text-teal-400 mb-4 animate-bounce-subtle">
        <Icon className="w-8 h-8" />
      </div>

      <h3 className="text-lg font-bold text-gray-900 dark:text-white">
        {title}
      </h3>

      <p className="mt-1 text-sm text-gray-500 dark:text-gray-400 max-w-md">
        {description}
      </p>

      {actionLabel && onAction && (
        <button
          onClick={onAction}
          className="mt-6 inline-flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-teal-600 to-teal-500 text-white font-medium text-sm rounded-xl shadow-md hover:from-teal-700 hover:to-teal-600 transition-all hover:scale-[1.02] active:scale-[0.98]"
        >
          <Icon className="w-4 h-4" />
          {actionLabel}
        </button>
      )}
    </div>
  );
}
