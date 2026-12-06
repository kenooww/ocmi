import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import { salaryAllotmentDetails } from './salaryAllotment.js';

const upper = (value) => String(value ?? '').toUpperCase().replace(/\s+/g, ' ').trim();

function formatWitnessDate(value) {
    if (!value) return { day: '', monthYear: '' };
    const date = new Date(`${String(value).slice(0, 10)}T00:00:00`);
    if (Number.isNaN(date.getTime())) return { day: String(value), monthYear: '' };

    return {
        day: String(date.getDate()).padStart(2, '0'),
        monthYear: date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' }).toUpperCase(),
    };
}

function formatDate(value) {
    if (!value) return '';
    const date = new Date(`${String(value).slice(0, 10)}T00:00:00`);
    if (Number.isNaN(date.getTime())) return String(value);
    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    return `${day}/${month}/${date.getFullYear()}`;
}

export async function buildContractPdf(templateBytes, contract, allotmentTemplateBytes) {
    const pdf = await PDFDocument.load(templateBytes);
    const font = await pdf.embedFont(StandardFonts.Helvetica);
    const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
    const page = pdf.getPages()[0];
    const c = contract || {};

    const putBaseline = (x, y, width, value, size = 8, useBold = false, align = 'left') => {
        const text = upper(value);
        if (!text) return;

        const textFont = useBold ? bold : font;
        let fittedSize = size;
        if (align === 'center') {
            fittedSize = Math.min(size, size * (width - 4) / textFont.widthOfTextAtSize(text, size));
        } else {
            while (fittedSize > 5 && bold.widthOfTextAtSize(text, fittedSize) > width - 4) {
                fittedSize -= 0.25;
            }
        }
        const textWidth = textFont.widthOfTextAtSize(text, fittedSize);
        page.drawText(text, {
            x: align === 'center' ? x + (width - textWidth) / 2 : x,
            y,
            size: fittedSize,
            font: textFont,
            color: rgb(0, 0, 0),
        });
    };

    // Text baselines match the printed rows in Contract.pdf (612 x 936 points).
    putBaseline(121, 751, 458, c.seafarer_name, 8.5, true);
    putBaseline(165, 739, 190, formatDate(c.date_of_birth), 8);
    putBaseline(362, 739, 214, c.place_of_birth, 8);
    putBaseline(189, 726, 390, c.permanent_address, 7.5);

    putBaseline(175, 713, 160, c.registration_no, 7);
    putBaseline(342, 713, 125, c.srb_no, 7);
    putBaseline(474, 713, 102, c.sid_no, 7);

    putBaseline(208, 659, 368, c.agency_name, 8, true);
    putBaseline(257, 647, 319, c.dmw_agency_principal, 8);
    putBaseline(268, 634, 308, c.principal_address, 7.5);
    putBaseline(168, 621, 408, c.shipper_name || c.principal_name, 8);
    putBaseline(179, 609, 397, c.shipper_address, 7.5);

    putBaseline(111, 558, 467, c.vessel_name, 8);
    putBaseline(75, 545, 122, c.imo_number, 8);
    putBaseline(203, 545, 230, c.flag, 8);
    putBaseline(440, 545, 137, c.vessel_type, 8);
    putBaseline(198, 533, 111, c.gross_registered_tonnage, 8);
    putBaseline(313, 533, 157, c.year_built, 8);
    putBaseline(474, 533, 103, c.classification_society, 8);

    putBaseline(172, 457, 398, c.duration, 8);
    putBaseline(111, 444, 459, c.position, 8);
    putBaseline(178, 431, 392, c.basic_monthly_salary, 8);
    putBaseline(142, 419, 428, c.hours_of_work, 8);
    putBaseline(117, 406, 453, c.overtime, 8);
    putBaseline(124, 393, 446, c.leave_pay, 8);
    putBaseline(133, 381, 437, c.coverage_of_cba, 8);
    putBaseline(264, 368, 306, c.collective_bargaining_agreement || 'NONE', 8);

    const witness = formatWitnessDate(c.contract_date);
    putBaseline(366, 229, 62, witness.day, 7.5);
    putBaseline(432, 229, 82, witness.monthYear, 7.5);
    putBaseline(521, 229, 56, c.contract_place, 7.5);

    // The template's signature rules are 223 points wide, at y=169 and y=65.
    putBaseline(58.25, 175, 223.25, c.seafarer_signature_name, 8, true, 'center');
    putBaseline(329.5, 175, 223.25, c.employer_name, 8, true, 'center');

    putBaseline(190.4, 73, 223.25, c.approved_by_name, 8, true, 'center');
    // Cover the approval-date caption printed in the template.
    page.drawRectangle({ x: 263, y: 35, width: 86, height: 14, color: rgb(1, 1, 1) });

    if (allotmentTemplateBytes) {
        const details = salaryAllotmentDetails(c);
        const allotmentPdf = await PDFDocument.load(allotmentTemplateBytes);
        const [allotmentCover, allotmentReminder] = await pdf.copyPages(allotmentPdf, [0, 1]);

        const textOnAllotment = (value, x, y, size = 7.5, useBold = false, width = 155) => {
            const content = upper(value);
            if (!content) return;

            let fittedSize = size;
            while (fittedSize > 5.5 && font.widthOfTextAtSize(content, fittedSize) > width - 4) {
                fittedSize -= 0.25;
            }

            allotmentCover.drawText(content, {
                x,
                y,
                size: fittedSize,
                font: useBold ? bold : font,
                color: rgb(0, 0, 0),
            });
        };

        // Crew table values are placed in the second and fourth columns.
        textOnAllotment(details.allotment_seafarer_name, 170, 888, 8, true, 130);
        textOnAllotment(details.allotment_position, 394, 888, 8);
        textOnAllotment(details.allotment_vessel_name, 170, 876, 8, false, 130);
        textOnAllotment(details.sss_no, 394, 876, 8);
        textOnAllotment(details.allotment_monthly_salary, 170, 864, 8, false, 130);
        textOnAllotment(details.philhealth_no, 394, 864, 8);
        textOnAllotment(details.overtime, 170, 851, 8, false, 130);
        textOnAllotment(details.pagibig_no, 394, 851, 8);
        textOnAllotment(details.leave_pay, 170, 839, 8, false, 130);
        textOnAllotment(formatDate(details.date_of_birth), 394, 839, 8);
        textOnAllotment(details.place_of_birth, 394, 827, 8);
        textOnAllotment(details.permanent_address, 394, 796, 7);

        const allotments = [
            { amount: c.allotment_amount, name: c.allottee_name, relationship: c.allottee_relationship, address: c.allottee_address, bank: c.allottee_bank, account: c.allottee_account_number },
            { amount: c.allotment_amount_2, name: c.allottee_2_name, relationship: c.allottee_2_relationship, address: c.allottee_2_address, bank: c.allottee_2_bank, account: c.allottee_2_account_number },
            { amount: c.allotment_amount_3, name: c.allottee_3_name, relationship: c.allottee_3_relationship, address: c.allottee_3_address, bank: c.allottee_3_bank, account: c.allottee_3_account_number },
        ];

        const allotteeRows = [
            { nameY: 742, addressY: 724, relationY: 742, amountY: 724, accountY: 688, bankY: 665 },
            { nameY: 624, addressY: 606, relationY: 624, amountY: 606, accountY: 570, bankY: 547 },
            { nameY: 507, addressY: 489, relationY: 507, amountY: 489, accountY: 453, bankY: 430 },
        ];

        allotments.forEach((allotment, index) => {
            const row = allotteeRows[index];
            textOnAllotment(allotment.name, 170, row.nameY, 8, true, 130);
            textOnAllotment(allotment.address, 170, row.addressY, 7, false, 130);
            textOnAllotment(allotment.relationship, 394, row.relationY, 8);
            textOnAllotment(allotment.amount, 394, row.amountY, 8);
            textOnAllotment(allotment.account, 394, row.accountY, 7);
            textOnAllotment(allotment.bank, 394, row.bankY, 7);
        });

        textOnAllotment(details.allotment_seafarer_name, 65, 393, 8, true, 232);
        textOnAllotment(formatDate(c.allotment_date), 447, 251, 7.5, false, 100);

        pdf.addPage(allotmentCover);
        pdf.addPage(allotmentReminder);
    }

    return { bytes: await pdf.save(), warnings: [] };
}
