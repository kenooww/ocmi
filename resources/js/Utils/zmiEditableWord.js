import {
    CheckBoxUtil, Document, ImageRun, ImportedXmlComponent, Packer, Paragraph, SectionType, SimpleField,
    Table, TableCell, TableLayoutType, TableRow, TextRun, WidthType,
} from 'docx';
import { deckExperienceValues, loadZmiPhoto, readZmiApplication, seaServiceValues } from './zmiApplicationData.js';

const A4_WIDTH = 11908;
const A4_HEIGHT = 16838;
const PORTRAIT_MARGIN = 1060;
const LANDSCAPE_MARGIN = 1170;
const PORTRAIT_WIDTH = A4_WIDTH - PORTRAIT_MARGIN * 2;
const LANDSCAPE_WIDTH = A4_HEIGHT - LANDSCAPE_MARGIN * 2;
const GREY = 'D8D8D8';
const NO_BORDER = { style: 'none' };
const OPEN_TABLE = {
    top: NO_BORDER, right: NO_BORDER, bottom: NO_BORDER, left: NO_BORDER,
    insideHorizontal: NO_BORDER, insideVertical: NO_BORDER,
};

const SEA_WIDTHS = [59, 93, 42, 84, 59, 67, 52, 41, 67, 59, 42, 68, 67, 59];
const SEA_COLUMNS = [
    'Vessel\nName', 'Company\n(Owners)', 'Rank', 'Type of Vessel', 'Propulsion type\nAZ, CPP',
    'Flag', 'Area of\noperation', 'GT', 'Type of\nEngine', 'BHP', 'Bollard\nPull',
    'Sign on Date\n(DD:MM:YYYY)', 'Sign off Date\n(DD:MM:YYYY)', 'Duration\n(Days : Month)',
];
const DECK_WIDTHS = [57, 64, 70, 96, 64, 53, 67, 75, 68, 68, 54, 64, 63];
const SIGNATURE_WIDTHS = [56, 204, 85, 56, 199, 85, 80, 199];
const PORTRAIT_HEADER_WIDTHS = [151, 393, 144, 136];
const LANDSCAPE_HEADER_WIDTHS = [106, 556, 102, 96];
const APPLICANT_WIDTHS = [181, 145, 139, 167, 20, 172];
const INFORMATION_WIDTHS = [181, 226, 225, 192];

const run = (text, options = {}) => new TextRun({ text: String(text ?? ''), font: 'Arial', ...options });
const formValue = (value) => String(value ?? '').toUpperCase();

function paragraph(value, { size = 19, alignment, bold = false, italics = false, after = 0, before = 0 } = {}) {
    const children = Array.isArray(value) ? value : String(value ?? '').split('\n').map((line, index) =>
        run(line, { break: index ? 1 : 0, size, bold, italics }));
    return new Paragraph({
        alignment,
        spacing: { before, after, line: (size + 3) * 10, lineRule: 'exact' },
        children,
    });
}

const spacer = (height) => new Paragraph({ spacing: { before: 0, after: 0, line: height, lineRule: 'exact' } });
const cell = (value, options = {}) => ({ value, ...options });
const center = (value, options = {}) => cell(value, { alignment: 'center', ...options });
const band = (value, span, options = {}) => cell(value, { span, bold: true, fill: GREY, ...options });
const row = (cells, height, header = false) => ({ cells, height, header });
const answer = (value, options) => cell(formValue(value), { size: 16, ...options });
const block = (weights, rows, options = {}) => ({ weights, rows, ...options });
const unruled = (children, height) => block([1], [row([cell('', { children })], height)], { borders: OPEN_TABLE });
const gap = (height) => unruled([spacer(20)], height);

function columnEdges(width, weights) {
    const total = weights.reduce((sum, weight) => sum + weight, 0);
    let position = 0;
    return [0, ...weights.map((weight) => {
        position += weight;
        return Math.round(width * position / total);
    })];
}

function pageTable(width, blocks, repeatHeader) {
    // One table keeps all sections on the page aligned, even in viewers that resize tables to fit their contents.
    const edgesByBlock = blocks.map(({ weights }) => columnEdges(width, weights));
    const edges = [...new Set(edgesByBlock.flat())].sort((a, b) => a - b);
    const widths = edges.slice(1).map((edge, index) => edge - edges[index]);
    const rows = blocks.flatMap(({ rows, height = 312, size = 19, padding = 90, borders }, index) => {
        const columns = edgesByBlock[index].map((edge) => edges.indexOf(edge));
        return rows.map((entry) => ({
            height,
            size,
            margins: { top: 12, bottom: 12, left: padding, right: padding },
            borders,
            columns,
            ...(Array.isArray(entry) ? { cells: entry } : entry),
        }));
    });
    const occupiedThrough = Array(widths.length).fill(-1);
    const pageHeaderLength = blocks[0].rows.length + blocks[1].rows.length;
    return new Table({
        alignment: 'center',
        width: { size: width, type: WidthType.DXA },
        layout: TableLayoutType.FIXED,
        columnWidths: widths,
        rows: rows.map(({ columns, cells, height, size, margins, borders, header }, index) => {
            let column = 0;
            return new TableRow({
                cantSplit: true,
                tableHeader: repeatHeader && (index < pageHeaderLength || header) ? true : undefined,
                height: { value: height, rule: 'atLeast' },
                children: cells.map((item) => {
                    const config = item && typeof item === 'object' ? item : cell(item);
                    const { value, span = 1, rowSpan = 1, fill, children, borders: cellBorders, ...textOptions } = config;
                    while (occupiedThrough[columns[column]] >= index) column += 1;
                    const start = columns[column];
                    const end = columns[column + span];
                    const cellWidth = widths.slice(start, end).reduce((sum, columnWidth) => sum + columnWidth, 0);
                    occupiedThrough.fill(index + rowSpan - 1, start, end);
                    column += span;
                    return new TableCell({
                        columnSpan: end - start,
                        rowSpan,
                        width: { size: cellWidth, type: WidthType.DXA },
                        borders: borders ? { ...borders, ...cellBorders } : cellBorders,
                        margins,
                        shading: fill ? { fill } : undefined,
                        verticalAlign: 'center',
                        children: children || [paragraph(value, { size, ...textOptions })],
                    });
                }),
            });
        }),
    });
}

function checkbox(label, checked, size = 18, alias = label) {
    const control = new ImportedXmlComponent('w:sdt');
    const properties = new ImportedXmlComponent('w:sdtPr');
    properties.push(new ImportedXmlComponent('w:alias', { 'w:val': alias }));
    properties.push(new CheckBoxUtil({ checked }));
    const content = new ImportedXmlComponent('w:sdtContent');
    // Text renders the same ballot-box glyph in viewers that display content controls as plain text.
    content.push(run(checked ? '☒' : '☐', { size }));
    control.push(properties);
    control.push(content);
    return [control, run(` ${label}`, { size })];
}

function checkboxPair(label, checked, size = 15) {
    return [
        ...checkbox('Yes', checked, size, `${label}: Yes`),
        run('   ', { size }),
        ...checkbox('No', false, size, `${label}: No`),
    ];
}

function headerRows(logo, pageNumber, pageCount) {
    const logoCell = logo
        ? cell('', { rowSpan: 3, children: [new Paragraph({
            alignment: 'center',
            children: [new ImageRun({ type: 'jpg', data: logo, transformation: { width: 100, height: 33 } })],
        })] })
        : center('ZMI HOLDINGS', { rowSpan: 3, bold: true });
    return [
        row([logoCell, center('FLEET PERSONNEL MANUAL\nFORMS', { rowSpan: 3, bold: true, size: 20 }), 'Document No.', 'FPM-SP-03-01'], 250),
        row(['Revision No. & Date', '01, 01.05.2025'], 250),
        row(['Page', cell([new SimpleField('PAGE', String(pageNumber)), run(' of ', { size: 15 }), new SimpleField('NUMPAGES', String(pageCount))])], 250),
        row([center('EMPLOYMENT APPLICATION FORM', { span: 4, bold: true, size: 20 })], 335),
    ].map((entry) => ({
        ...entry,
        cells: entry.cells.map((item) => typeof item === 'string' ? cell(item, { size: 15 }) : item),
    }));
}

function formHeader(width, logo, pageNumber, pageCount) {
    return block(width === PORTRAIT_WIDTH ? PORTRAIT_HEADER_WIDTHS : LANDSCAPE_HEADER_WIDTHS,
        headerRows(logo, pageNumber, pageCount), { size: 15 });
}

function applicantRows(client, company, photo) {
    let photoChildren;
    if (photo) {
        const scale = Math.min(123 / photo.width, 150 / photo.height);
        photoChildren = [new Paragraph({ alignment: 'center', children: [new ImageRun({
            type: 'png', data: photo.bytes,
            transformation: { width: photo.width * scale, height: photo.height * scale },
        })] })];
    }
    const matchName = client.last_name || (!client.first_name && !client.middle_name ? client.name : '');
    const nameCell = (value, caption, borders) => center('', {
        borders,
        children: [
            paragraph(formValue(value), { alignment: 'center', size: 20 }),
            paragraph(caption, { alignment: 'center' }),
        ],
    });
    return [
        row([
            'Name of Applicant:',
            nameCell(matchName, '(Surname)', { right: NO_BORDER }),
            nameCell(client.first_name, '(Given Name)', { left: NO_BORDER, right: NO_BORDER }),
            nameCell(client.middle_name, '(Middle Name)', { left: NO_BORDER }),
            cell('', { rowSpan: 6, borders: { top: NO_BORDER, bottom: NO_BORDER } }),
            cell('', { rowSpan: 6, children: photoChildren }),
        ], 645),
        ['Rank Applied for:', answer(client.position_applied_for, { span: 3 })],
        ['Date of Application:', answer(client.date_applied, { span: 3 })],
        ['Direct Application:', cell([
            ...checkbox('Yes', false), run('   '), ...checkbox('No', true), run('   (if No, indicate below the agency name)', { size: 17 }),
        ], { span: 3 })],
        ['Agency Name:', answer(company.company_name, { span: 3 })],
        ['Availability:', answer(client.availability, { span: 3 })],
    ];
}

const pair = (left, leftValue, right, rightValue) => [left, answer(leftValue), right, answer(rightValue)];
const full = (label, value) => [label, answer(value, { span: 3 })];

function informationRows(client, data) {
    const { passport, book, coc, gmdss, boilerSuit, safetyShoe, status } = data;
    const statusChecks = [
        ...checkbox('Married', status === 'married'), run('       '),
        ...checkbox('Single', status === 'single'), run('       '),
        ...checkbox('Other:', Boolean(status) && !['married', 'single'].includes(status)),
    ];
    return [
        [band('Basic Information', 4)],
        pair('Nationality', client.nationality, 'Mother Full Name', client.mothers_maiden_name),
        pair('Religion', client.religion, 'Sector / Sub caste', client.sector_sub_caste),
        pair('Date of Birth & Age', client.date_of_birth, 'Place & Country Of Birth', client.place_of_birth),
        full('Permanent Address', client.current_home_address),
        pair('Telephone Numbers', client.telephone_numbers || client.fax_no, 'Mobile No.: (Home)', client.personal_mobile_no),
        pair('Email', client.email_address || client.email, 'Mobile No.:(UAE,KSA,QA)', client.whatsapp_number),
        row([
            'Marital Status (please mark)',
            cell(statusChecks, { span: 2, borders: { right: NO_BORDER } }),
            answer(['married', 'single'].includes(status) ? '' : client.status, { borders: { left: NO_BORDER } }),
        ], 408),
        [
            cell('Next of kin / Relative to be contacted (in case of emergency)', { rowSpan: 2 }),
            cell([run('Name: ', { size: 19 }), run(formValue(client.next_of_kin), { size: 16 })], { borders: { right: NO_BORDER } }),
            cell([run('Relation: ', { size: 19 }), run(formValue(client.relationship), { size: 16 })], { span: 2, borders: { left: NO_BORDER } }),
        ],
        [cell([
            run('Contact Details: ', { size: 19 }),
            run(formValue([client.contact_person, client.emergency_contact].filter(Boolean).join(' / ')), { size: 16 }),
        ], { span: 3 })],
        row(full('Nearest International Airport, Country', client.nearest_airport), 410),
        pair('Passport Number', passport.number, 'Date Issued', passport.date_of_issue),
        pair('Country of Issue', passport.place_of_issue, 'Expiry Date', passport.date_of_expiry),
        row(pair('Seaman Book\nNumber', book.number, 'Date Issued', book.date_of_issue), 410),
        pair('Country of Issue', book.place_of_issue, 'Expiry Date', book.date_of_expiry),
        [band('PPE Details', 4)],
        pair('Boiler Suite Size', boilerSuit, 'Safety Shoe Size', safetyShoe),
        [band('Certificate of Competency Details', 4)],
        pair('Certificate Grade', coc.name, 'Expiry Date', coc.date_of_expiry),
        pair('Certificate Number', coc.certificate_number, 'Country Of Issue', coc.place_of_issue),
        pair('STCW Regulation', coc.stcw_regulation, 'Revalidation Date', coc.revalidation_date),
        row(pair('Endorsement\nNumber', coc.endorsement_number, 'Expiry Date', coc.endorsement_expiry_date), 450),
        [band('GMDSS Certificate Details', 4)],
        pair('Certificate Number', gmdss.certificate_number || gmdss.number, 'Expiry Date', gmdss.date_of_expiry),
        row(pair('Endorsement\nNumber', gmdss.endorsement_number, 'Expiry Date', gmdss.endorsement_expiry_date), 430),
    ];
}

function flagTable(records, showHeading = false) {
    const headings = showHeading ? [
        [band([run('Flag Documents ', { bold: true, size: 19 }), run('(If the document is available, provide the expiry date)', { italics: true, size: 19 })], 7)],
        ['', ...['COC', 'Endorsement', 'Seaman’s Book'].map((value) => center(value, { span: 2, bold: true }))],
        row(['', ...Array.from({ length: 3 }, () => [center('Available'), center('Expiry Date')]).flat()], 278),
    ] : [];
    const entries = records.map(([flag, expiry]) => [
        cell(flag, { bold: true, size: 18 }),
        center(checkboxPair(`${flag} COC`, Boolean(expiry))),
        answer(expiry),
        center(checkboxPair(`${flag} endorsement`, false)),
        answer(''),
        center(checkboxPair(`${flag} seaman’s book`, false)),
        answer(''),
    ]);
    return block([114, 121, 113, 121, 105, 121, 129], [...headings, ...entries], { padding: 48, size: 16 });
}

function approvalTable() {
    return block([150, 112, 150, 108, 304], [
        [band('Client Approval', 5)],
        [cell('Do you have the valid document for the below? If yes, indicate the issue date.', { span: 5, borders: { bottom: NO_BORDER } })],
        ['1. Client Approval', cell([...checkbox('Yes', false), run('    '), ...checkbox('No', false)], { span: 2 }), 'Issue Date:', answer('')],
        ['Client Name:', answer('', { span: 4 })],
    ], { height: 285 });
}

function certificateTable(title, records, note) {
    const titleRow = note
        ? row([band('', 4, { children: [paragraph(title, { bold: true }), paragraph(note, { italics: true })] })], 810, true)
        : row([band(title, 4)], 322, true);
    return block([306, 159, 166, 193], [
        titleRow,
        row(['', ...['Issue Date', 'Expiry Date', 'Issued At'].map((value) => center(value, { bold: true }))], 322, true),
        ...records.map((record) => [record.name, answer(record.date_of_issue), answer(record.date_of_expiry), answer(record.place_of_issue)]),
    ]);
}

function referenceTable(employers) {
    return block([224, 252, 159, 189], [
        [band('Reference From Last Two Employers [All details are Mandatory]', 4)],
        ...Array.from({ length: 2 }, (_, index) => {
            const record = employers[index] || {};
            return [
                [`Company ${index + 1}`, answer(record.company, { span: 3 })],
                pair('Contact Person Name', record.contact_person_name, 'Designation', record.designation),
                pair('Contact Numbers', record.contact_person_number, 'Country', record.country),
            ];
        }).flat(),
    ]);
}

function experienceRows(records, limit, values) {
    return Array.from({ length: limit }, (_, index) =>
        values(records[index] || {}).map((value) => answer(value, { size: 14 })));
}

function seaTable(records) {
    return block(SEA_WIDTHS, [
        row([center('', { span: 14, children: [
            paragraph('Record of Sea Service', { alignment: 'center', size: 16 }),
            paragraph('(Recent Vessel/MOU First)', { alignment: 'center', size: 16, italics: true }),
        ] })], 565, true),
        row(SEA_COLUMNS.map((column) => center(column)), 835, true),
        ...experienceRows(records, 15, seaServiceValues),
    ], { height: 290, size: 16, padding: 40 });
}

function deckTable(records) {
    const merge = (value, rowSpan) => center(value, { rowSpan });
    return block(DECK_WIDTHS, [
        row([band('DECK Officers Experience', 13, { alignment: 'center' })], 275, true),
        row([
            merge('Vessel\nName', 3), merge('Charterer', 3), merge('Area of Operation\n(Oil field)', 3),
            merge('DP (TYPE OF OPERATION, HOURS)', 3), merge('SUPPLY', 3),
            center('PERIOD OF OPERATION (in Months)', { span: 8 }),
        ], 315, true),
        row([
            merge('DSV', 2), merge('SURVEY', 2),
            ...['ANCHOR HANDLING', 'TOWING', 'SELF ELEVATING BARGE'].map((value) => center(value, { span: 2 })),
        ], 535, true),
        row(['ANCHOR TYPE', 'ANCHOR WEIGHT', 'BARGES', 'RIG MOVE', 'Propelled', 'None Propelled'].map((value) => center(value)), 550, true),
        ...experienceRows(records, 7, deckExperienceValues),
    ], { height: 695, size: 17, padding: 42 });
}

function signatures(fields) {
    return block(SIGNATURE_WIDTHS, [[
        fields[0][0], answer(fields[0][1], { borders: { bottom: { style: 'single', size: 4 } } }), '',
        fields[1][0], answer(fields[1][1], { borders: { bottom: { style: 'single', size: 4 } } }), '',
        fields[2][0], answer(fields[2][1], { borders: { bottom: { style: 'single', size: 4 } } }),
    ]], { borders: OPEN_TABLE, size: 17, padding: 0 });
}

function section(children, landscape) {
    const side = landscape ? LANDSCAPE_MARGIN : PORTRAIT_MARGIN;
    return {
        properties: {
            type: SectionType.NEXT_PAGE,
            page: {
                size: { width: A4_WIDTH, height: A4_HEIGHT, orientation: landscape ? 'landscape' : 'portrait' },
                margin: { top: 718, bottom: 460, left: side, right: side },
            },
        },
        children,
    };
}

function recordPages(records, limit) {
    return Array.from({ length: Math.max(1, Math.ceil(records.length / limit)) }, (_, index) =>
        records.slice(index * limit, (index + 1) * limit));
}

export async function buildEditableZmiWord(client, company = {}) {
    const data = readZmiApplication(client);
    const [logo, photo] = await Promise.all([
        fetch('/images/zmi-holdings-header.jpeg')
            .then((response) => response.ok ? response.arrayBuffer() : null)
            .catch(() => null),
        client.avatar ? loadZmiPhoto(client.avatar).catch(() => null) : null,
    ]);
    const seaPages = recordPages(data.sea, 15);
    const deckPages = recordPages(data.deck, 7);
    const pageCount = 2 + seaPages.length + deckPages.length;
    const page = (index, landscape, blocks) => {
        const width = landscape ? LANDSCAPE_WIDTH : PORTRAIT_WIDTH;
        return section([pageTable(width, [
            formHeader(width, logo, index, pageCount),
            gap(landscape ? 230 : 228),
            ...blocks,
        ], landscape)], landscape);
    };
    const sections = [
        page(1, false, [
            block(APPLICANT_WIDTHS, applicantRows(client, company, photo)),
            gap(157),
            block(INFORMATION_WIDTHS, informationRows(client, data)),
            flagTable([['St. Vincent', data.stVincent.date_of_expiry]], true),
        ]),
        page(2, false, [
            flagTable([['Panama', data.panama.date_of_expiry], ['Others:\n(Specify)', '']]),
            approvalTable(),
            certificateTable(
                'STCW Certificate Details', data.stcw,
                'All must be valid – If validity of certificate is not mentioned on the certificates, expiry dates to be considered as 3 years from date of issue of certificate.',
            ),
            certificateTable('Offshore Training Certificate Details', data.offshore),
            referenceTable(data.employers),
        ]),
        ...seaPages.map((records, index) => page(3 + index, true, [
            seaTable(records),
            gap(490),
            unruled([
                paragraph([run('•     Note: Type of Engines & BHP: Mandatory for Engineers', { bold: true, highlight: 'yellow', size: 17 })], { after: 105 }),
                paragraph('I hereby confirm that all the above furnished details are true.', { italics: true, size: 17, after: 160 }),
            ], 0),
            signatures([['Name:', data.name], ['Rank:', client.position_applied_for], ['Signature:', '']]),
        ])),
        ...deckPages.map((records, index) => page(3 + seaPages.length + index, true, [
            deckTable(records),
            gap(440),
            signatures([['Name:', data.name], ['Signature:', ''], ['Date:', '']]),
        ])),
    ];
    return Packer.toBlob(new Document({
        title: 'ZMI Employment Application Form',
        features: { updateFields: true },
        compatibility: { version: 15 },
        sections,
    }));
}
