export default function Modal({
  isOpen,
  onClose,
  children,
  title,
  maxWidthClass = 'max-w-lg',
}) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-sm overflow-y-auto">
      <div className={`w-[95%] ${maxWidthClass} mx-auto p-4 sm:p-6 bg-white dark:bg-zinc-900 border border-gray-100 dark:border-zinc-800 rounded-2xl shadow-xl max-h-[90vh] overflow-y-auto animate-modal-enter my-auto`}>
        
        {/* Header do Modal */}
        <div className="pb-3 mb-4 border-b border-gray-100 dark:border-zinc-800 flex justify-between items-center bg-transparent">
          <h3 className="text-lg sm:text-xl font-bold text-gray-900 dark:text-white leading-tight">{title}</h3>
          <button 
            type="button"
            onClick={onClose}
            className="text-gray-400 dark:text-zinc-400 hover:text-gray-600 dark:hover:text-white transition p-1.5 rounded-lg hover:bg-gray-100 dark:hover:bg-zinc-800"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Conteúdo */}
        <div className="text-gray-900 dark:text-zinc-100 text-sm font-medium">
          {children}
        </div>
      </div>
    </div>
  );
}