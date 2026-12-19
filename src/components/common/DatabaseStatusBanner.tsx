import { Database, FileJson } from 'lucide-react';

interface DatabaseStatusBannerProps {
  dbConfigured: boolean;
  dbConnected: boolean;
  dbError: string | null;
  missingSeedFiles: string[];
}

export function DatabaseStatusBanner({
  dbConfigured,
  dbConnected,
  dbError,
  missingSeedFiles,
}: DatabaseStatusBannerProps) {
  if (dbConfigured && dbConnected && missingSeedFiles.length === 0) {
    return null;
  }

  return (
    <section
      aria-label="حالة قاعدة البيانات"
      className="bg-[#FFF9FB] border-b border-[#C9967F]/25"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm text-[#4A2640]">
          <div className="flex items-center gap-2">
            {!dbConfigured || !dbConnected ? (
              <Database className="w-4 h-4 text-[#F500BC] shrink-0" />
            ) : (
              <FileJson className="w-4 h-4 text-[#F500BC] shrink-0" />
            )}
            {!dbConfigured ? (
              <span>
                <strong className="text-[#2A1022]">وضع المعاينة البصرية:</strong> قاعدة البيانات <code className="px-1 py-0.5 rounded bg-[#F8DDEB]/60 font-mono text-[11px]">DATABASE_URL</code> غير مربوطة بعد، والأسعار الحقيقية ستظهر فور ربطها وإرفاق <code className="px-1 py-0.5 rounded bg-[#F8DDEB]/60 font-mono text-[11px]">products.json</code>.
              </span>
            ) : !dbConnected ? (
              <span className="text-[#B91C1C]">
                تعذر الاتصال بقاعدة البيانات: {dbError || 'يرجى فحص DATABASE_URL'}
              </span>
            ) : (
              <span>
                قاعدة البيانات متصلة — بانتظار إرفاق: <strong className="font-mono text-xs">{missingSeedFiles.join(' ، ')}</strong>
              </span>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
