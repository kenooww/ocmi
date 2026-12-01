import React, { useEffect, useState } from 'react';
import { Link, usePage } from '@inertiajs/react';
import { Download } from 'lucide-react';
import AdminTabs from './AdminTabs';

export default function ZmiPdfPreview({ client }) {
    const { companySettings } = usePage().props;
    const [result, setResult] = useState({ url: null, error: null, warnings: [] });
    const [wordError, setWordError] = useState(null);
    const [wordMode, setWordMode] = useState(null);
    const [attempt, setAttempt] = useState(0);
    useEffect(() => {
        let cancelled = false;
        let url;
        setResult({ url: null, error: null, warnings: [] });
        (async () => {
            const [{ buildZmiPdf }, response] = await Promise.all([
                import('@/Utils/zmiPdf'), fetch('/forms/zmi-employment-application-blank.pdf'),
            ]);
            if (!response.ok) throw new Error('Unable to load the ZMI PDF template.');
            const templateBytes = await response.arrayBuffer();
            const { bytes, warnings } = await buildZmiPdf(templateBytes, client, companySettings || {});
            if (cancelled) return;
            url = URL.createObjectURL(new Blob([bytes], { type: 'application/pdf' }));
            setResult({ url, templateBytes, warnings, error: null });
        })().catch((error) => {
            if (!cancelled) setResult({ url: null, warnings: [], error: error.message || 'Unable to prepare the PDF.' });
        });
        return () => { cancelled = true; if (url) URL.revokeObjectURL(url); };
    }, [client, companySettings, attempt]);
    const name = [client.first_name, client.last_name].filter(Boolean).join('-') || 'seafarer';
    const downloadWord = async (mode) => {
        if (!result.url || wordMode) return;
        setWordMode(mode);
        setWordError(null);
        let wordUrl;
        try {
            let wordBlob;
            if (mode === 'layout') {
                const [{ buildZmiPdf }, { buildZmiWordDocument }] = await Promise.all([
                    import('@/Utils/zmiPdf'),
                    import('@/Utils/zmiPdfToWord'),
                ]);
                const { bytes, fields } = await buildZmiPdf(result.templateBytes, client, companySettings || {}, { forWord: true });
                wordBlob = await buildZmiWordDocument(bytes, fields);
            } else {
                const { buildEditableZmiWord } = await import('@/Utils/zmiEditableWord');
                wordBlob = await buildEditableZmiWord(client, companySettings || {});
            }
            wordUrl = URL.createObjectURL(wordBlob);
            const link = document.createElement('a');
            link.href = wordUrl;
            link.download = `ZMI-Application-${name}${mode === 'layout' ? '-PDF-Layout' : ''}.docx`;
            document.body.appendChild(link);
            link.click();
            link.remove();
        } catch (error) {
            setWordError(error.message || 'Unable to prepare the Word document.');
        } finally {
            if (wordUrl) window.setTimeout(() => URL.revokeObjectURL(wordUrl), 1000);
            setWordMode(null);
        }
    };
    return (
        <AdminTabs activeTab="clients" title="ZMI Application Form (PDF)">
            <div className="space-y-4 p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <Link href={route('admin.seafarers.show', client.id)} className="text-sm text-slate-600">← Back to Seafarers</Link>
                    <div className="flex flex-wrap gap-3">
                        {result.url && <>
                            <a href={result.url} target="_blank" rel="noopener noreferrer" className="rounded bg-[#0A2436] px-4 py-2 text-sm font-semibold text-white">Open PDF / Print</a>
                            <a href={result.url} download={`ZMI-Application-${name}.pdf`} className="rounded bg-emerald-700 px-4 py-2 text-sm font-semibold text-white">Download PDF</a>
                            <button
                                type="button"
                                onClick={() => downloadWord('editable')}
                                disabled={Boolean(wordMode)}
                                className="inline-flex items-center gap-2 rounded bg-[#1F6F5C] px-4 py-2 text-sm font-semibold text-white hover:bg-[#175846] disabled:cursor-wait disabled:opacity-70"
                            >
                                <Download size={16} />
                                {wordMode === 'editable' ? 'Preparing Word…' : 'Download Editable Word'}
                            </button>
                            <button
                                type="button"
                                onClick={() => downloadWord('layout')}
                                disabled={Boolean(wordMode)}
                                className="rounded border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-wait disabled:opacity-70"
                            >
                                {wordMode === 'layout' ? 'Preparing Word…' : 'Word (PDF Layout)'}
                            </button>
                        </>}
                    </div>
                </div>
                <p className="text-sm text-slate-600">Review the completed form, then print using the PDF viewer’s print control.</p>
                {result.warnings.map((warning) => <p key={warning} className="rounded bg-amber-50 p-3 text-sm text-amber-900">{warning}</p>)}
                {wordError && <p role="alert" className="rounded bg-red-50 p-3 text-sm text-red-800">{wordError}</p>}
                {result.error ? <div role="alert" className="rounded bg-red-50 p-4 text-red-800">{result.error} <button type="button" onClick={() => setAttempt((value) => value + 1)} className="ml-3 underline">Retry</button></div>
                    : result.url ? <iframe title="Completed ZMI employment application PDF" src={result.url} className="h-[80vh] w-full rounded border border-slate-200 bg-white" />
                        : <p role="status" className="p-6 text-slate-600">Preparing ZMI application PDF…</p>}
            </div>
        </AdminTabs>
    );
}
