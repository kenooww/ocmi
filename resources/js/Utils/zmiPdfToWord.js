import { Document, ImageRun, Packer, Paragraph, SectionType, TextRun } from 'docx';
import { ShapeRun } from 'docx/shapes';
import { getDocument, GlobalWorkerOptions } from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

const PX_PER_POINT = 96 / 72;
const TWIPS_PER_POINT = 20;
const EMUS_PER_POINT = 12700;

async function renderPage(page) {
    const viewport = page.getViewport({ scale: 3 });
    const canvas = document.createElement('canvas');
    canvas.width = Math.ceil(viewport.width);
    canvas.height = Math.ceil(viewport.height);

    try {
        const context = canvas.getContext('2d');
        if (!context) throw new Error('Unable to prepare a form page for Word.');
        await page.render({ canvasContext: context, viewport, background: '#ffffff' }).promise;

        const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
        if (!blob) throw new Error('Unable to encode a form page for Word.');
        return new Uint8Array(await blob.arrayBuffer());
    } finally {
        canvas.width = 0;
        canvas.height = 0;
        page.cleanup();
    }
}

function editableField(field) {
    const fontSize = Math.round(field.size * 2);
    // The PDF coordinates describe a baseline, while Word positions the top of the line box.
    const top = field.baseline - (fontSize / 2) * 0.9;
    const left = field.x - (field.align === 'center' ? 1 : 0);
    return new ShapeRun({
        type: 'rectangle',
        line: 'none',
        transformation: {
            width: (field.width + 2) * PX_PER_POINT,
            height: Math.max(field.bottom - top, field.lines.length * field.lineHeight) * PX_PER_POINT,
        },
        floating: {
            zIndex: 2,
            horizontalPosition: { relative: 'page', offset: Math.round(left * EMUS_PER_POINT) },
            verticalPosition: { relative: 'page', offset: Math.round(top * EMUS_PER_POINT) },
            wrap: { type: 'none' },
        },
        textOptions: {
            verticalAlignment: 'top',
            margins: { top: 0, right: 0, bottom: 0, left: 0 },
        },
        children: [new Paragraph({
            alignment: field.align,
            spacing: { before: 0, after: 0, line: Math.round(field.lineHeight * TWIPS_PER_POINT), lineRule: 'exact' },
            children: field.lines.map((line, index) => new TextRun({
                text: line, break: index ? 1 : 0, font: 'Arial', size: fontSize,
            })),
        })],
    });
}

export async function buildZmiWordDocument(pdfBytes, fieldsByPage) {
    GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

    const loadingTask = getDocument({ data: pdfBytes });
    try {
        const pdf = await loadingTask.promise;
        const sections = [];
        for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber += 1) {
            const page = await pdf.getPage(pageNumber);
            const { width, height } = page.getViewport({ scale: 1 });
            const landscape = width > height;
            const background = new ImageRun({
                type: 'png',
                data: await renderPage(page),
                transformation: { width: width * PX_PER_POINT, height: height * PX_PER_POINT },
                floating: {
                    zIndex: 1,
                    horizontalPosition: { relative: 'page', offset: 0 },
                    verticalPosition: { relative: 'page', offset: 0 },
                    wrap: { type: 'none' },
                },
            });
            sections.push({
                properties: {
                    type: SectionType.NEXT_PAGE,
                    page: {
                        size: {
                            // docx swaps the supplied dimensions for landscape sections.
                            width: Math.round((landscape ? height : width) * TWIPS_PER_POINT),
                            height: Math.round((landscape ? width : height) * TWIPS_PER_POINT),
                            orientation: landscape ? 'landscape' : 'portrait',
                        },
                        margin: { top: 0, right: 0, bottom: 0, left: 0, header: 0, footer: 0 },
                    },
                },
                children: [new Paragraph({
                    spacing: { before: 0, after: 0, line: 20, lineRule: 'exact' },
                    children: [background, ...fieldsByPage[pageNumber - 1].map(editableField)],
                })],
            });
        }

        return Packer.toBlob(new Document({ sections }));
    } finally {
        await loadingTask.destroy();
    }
}
