import { Button } from '@/components/ui/button';
import { SharedData } from '@/types';
import { router, usePage } from '@inertiajs/react';
import { Download, FileSpreadsheet, FileText, Upload } from 'lucide-react';
import { useRef, useState } from 'react';

interface CmsImportExportProps {
  importEndpoint: string;
  templateUrl?: string;
  exportUrl: string;
  exportPdfUrl: string;
  importLabel?: string;
  templateLabel?: string;
}

export default function CmsImportExport({
  importEndpoint,
  templateUrl,
  exportUrl,
  exportPdfUrl,
  importLabel = 'استيراد من Excel',
  templateLabel = 'تحميل قالب الاستيراد',
}: CmsImportExportProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [importing, setImporting] = useState(false);
  const flash = usePage<SharedData>().props.flash;

  const handleImport = () => {
    const file = fileInputRef.current?.files?.[0];
    if (!file) return;

    setImporting(true);
    const formData = new FormData();
    formData.append('file', file);

    router.post(importEndpoint, formData, {
      forceFormData: true,
      onFinish: () => {
        setImporting(false);
        if (fileInputRef.current) {
          fileInputRef.current.value = '';
        }
      },
    });
  };

  return (
    <div className="flex flex-col gap-3">
      {(flash.success || (flash.import_errors && flash.import_errors.length > 0)) && (
        <div className="space-y-2">
          {flash.success && <div className="border-success/20 bg-success/10 text-success rounded-xl border px-4 py-2.5 text-sm">{flash.success}</div>}
          {flash.import_errors && flash.import_errors.length > 0 && (
            <div className="border-warning/20 bg-warning/10 text-warning rounded-xl border px-4 py-2.5 text-sm">
              <div className="mb-1 font-bold">ملاحظات الاستيراد ({flash.import_errors.length}):</div>
              <ul className="list-disc space-y-1 ps-5">
                {flash.import_errors.map((error, i) => (
                  <li key={i}>{error}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <input ref={fileInputRef} type="file" accept=".xlsx,.xls,.csv" className="hidden" onChange={handleImport} />
        <Button variant="outline" size="sm" disabled={importing} onClick={() => fileInputRef.current?.click()} className="gap-2">
          <Upload className="h-4 w-4" />
          {importing ? 'جاري الاستيراد...' : importLabel}
        </Button>

        {templateUrl && (
          <Button variant="ghost" size="sm" asChild className="gap-2">
            <a href={templateUrl}>
              <FileSpreadsheet className="h-4 w-4" />
              {templateLabel}
            </a>
          </Button>
        )}

        <Button variant="outline" size="sm" asChild className="gap-2">
          <a href={exportUrl} className="!gap-2">
            <Download className="h-4 w-4" />
            تصدير Excel
          </a>
        </Button>

        <Button variant="outline" size="sm" asChild className="gap-2">
          <a href={exportPdfUrl} target="_blank" rel="noopener noreferrer">
            <FileText className="h-4 w-4" />
            تصدير PDF
          </a>
        </Button>
      </div>
    </div>
  );
}
