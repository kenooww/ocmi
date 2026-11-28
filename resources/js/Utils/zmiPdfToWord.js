import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

const PDF_POINTS_TO_DOCX_PIXELS = 96 / 72;
const PDF_POINTS_TO_TWIPS = 20;

export async function buildZmiWordDocument(pdfBytes) {
    const [pdfjs, { Document, ImageRun, Packer, Paragraph, SectionType }] = await Promise.all([
        import('pdfjs-dist'),
        import('docx'),
    ]);
    pdfjs.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

    const loadingTask = pdfjs.getDocument({ data: pdfBytes });
    const pdf = await loadingTask.promise;
    try {
        const sections = [];
        for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber += 1) {
            const page = await pdf.getPage(pageNumber);
            const pageSize = page.getViewport({ scale: 1 });
            const renderScale = 2.5;
            const viewport = page.getViewport({ scale: renderScale });
            const canvas = document.createElement('canvas');
            canvas.width = Math.ceil(viewport.width);
            canvas.height = Math.ceil(viewport.height);
            const context = canvas.getContext('2d');
            if (!context) throw new Error('Unable to prepare a page image for the Word document.');

            await page.render({ canvasContext: context, viewport, background: '#ffffff' }).promise;
            const imageBlob = await new Promise((resolve, reject) => {
                canvas.toBlob((blob) => blob ? resolve(blob) : reject(new Error('Unable to encode a PDF page for Word.')), 'image/png');
            });
            const imageData = new Uint8Array(await imageBlob.arrayBuffer());
            canvas.width = 0;
            canvas.height = 0;

            const width = Math.round(pageSize.width * PDF_POINTS_TO_DOCX_PIXELS);
            const height = Math.round(pageSize.height * PDF_POINTS_TO_DOCX_PIXELS);
            sections.push({
                properties: {
                    ...(pageNumber > 1 ? { type: SectionType.NEXT_PAGE } : {}),
                    page: {
                        size: {
                            width: Math.round(pageSize.width * PDF_POINTS_TO_TWIPS),
                            height: Math.round(pageSize.height * PDF_POINTS_TO_TWIPS),
                            orientation: pageSize.width > pageSize.height ? 'landscape' : 'portrait',
                        },
                        margin: { top: 0, right: 0, bottom: 0, left: 0 },
                    },
                },
                children: [new Paragraph({
                    alignment: 'center',
                    spacing: { before: 0, after: 0 },
                    children: [new ImageRun({
                        data: imageData,
                        transformation: { width, height },
                    })],
                })],
            });
            page.cleanup();
        }

        return Packer.toBlob(new Document({ sections }));
    } finally {
        await loadingTask.destroy();
    }
}