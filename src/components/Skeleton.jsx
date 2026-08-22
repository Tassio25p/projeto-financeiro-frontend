export function SkeletonCard() {
  return (
    <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-sm border border-gray-100 dark:border-gray-700 animate-pulse">
      <div className="flex items-center justify-between">
        <div className="h-4 w-28 bg-gray-200 dark:bg-gray-700 rounded-md"></div>
        <div className="w-10 h-10 bg-gray-200 dark:bg-gray-700 rounded-full"></div>
      </div>
      <div className="h-8 w-36 bg-gray-200 dark:bg-gray-700 rounded-md mt-4"></div>
      <div className="h-3 w-24 bg-gray-200 dark:bg-gray-700 rounded-md mt-2"></div>
    </div>
  );
}

export function SkeletonTableRow() {
  return (
    <tr className="animate-pulse border-b border-gray-100 dark:border-gray-700/50">
      <td className="py-4 px-4"><div className="h-4 w-32 bg-gray-200 dark:bg-gray-700 rounded"></div></td>
      <td className="py-4 px-4"><div className="h-4 w-20 bg-gray-200 dark:bg-gray-700 rounded"></div></td>
      <td className="py-4 px-4"><div className="h-4 w-24 bg-gray-200 dark:bg-gray-700 rounded"></div></td>
      <td className="py-4 px-4"><div className="h-4 w-20 bg-gray-200 dark:bg-gray-700 rounded"></div></td>
      <td className="py-4 px-4"><div className="h-4 w-16 bg-gray-200 dark:bg-gray-700 rounded"></div></td>
    </tr>
  );
}

export function SkeletonChart() {
  return (
    <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-sm border border-gray-100 dark:border-gray-700 animate-pulse flex flex-col items-center justify-center min-h-[300px]">
      <div className="w-44 h-44 rounded-full border-8 border-gray-200 dark:border-gray-700 flex items-center justify-center"></div>
      <div className="h-4 w-32 bg-gray-200 dark:bg-gray-700 rounded mt-6"></div>
    </div>
  );
}
