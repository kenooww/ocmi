import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import { formatContractTerm } from './contractTerms.js';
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

    const putBaseline = (x, y, width, value, size = 8, { useBold = false, align = 'left', preserveCase = false } = {}) => {
        const text = preserveCase ? value : upper(value);
        if (!text) return;

        const textFont = useBold ? bold : font;
        const textWidth = textFont.widthOfTextAtSize(text, size);
        const scale = Math.min(1, (width - 4) / textWidth);
        page.drawText(text, {
            x: align === 'center' ? x + (width - textWidth * scale) / 2 : x,
            y,
            size: size * scale,
            font: textFont,
            color: rgb(0, 0, 0),
        });
    };

    const putTerm = (x, y, width, key) => {
        putBaseline(x, y, width, formatContractTerm(key, c), 8, { preserveCase: true });
    };

    // Start inside each printed underline and fit the value before the underline ends.
    putBaseline(124, 751, 457, c.seafarer_name, 8.5, { useBold: true });
    putBaseline(167, 739, 121, formatDate(c.date_of_birth), 8);
    putBaseline(368, 739, 212, c.place_of_birth, 8);
    putBaseline(192, 726, 390, c.permanent_address, 7.5);

    putBaseline(179, 713, 115, c.registration_no, 7);
    putBaseline(354, 713, 84, c.srb_no, 7);
    putBaseline(490, 713, 90, c.sid_no, 7);

    putBaseline(211, 659, 372, c.agency_name, 8, { useBold: true });
    putBaseline(260, 647, 322, c.dmw_agency_principal, 8);
    putBaseline(271, 634, 310, c.principal_address, 7.5);
    putBaseline(171, 621, 408, c.shipper_name || c.principal_name, 8);
    putBaseline(182, 609, 396, c.shipper_address, 7.5);

    putBaseline(115, 558, 463, c.vessel_name, 8);
    putBaseline(76, 545, 95, c.imo_number, 8);
    putBaseline(210, 545, 157, c.flag, 8);
    putBaseline(457, 545, 120, c.vessel_type, 8);
    putBaseline(200, 533, 60, c.gross_registered_tonnage, 8);
    putBaseline(321, 533, 47, c.year_built, 8);
    putBaseline(489, 533, 90, c.classification_society, 8);

    putTerm(172, 457, 398, 'duration');
    putBaseline(111, 444, 459, c.position, 8);
    putTerm(178, 431, 392, 'basic_monthly_salary');
    putTerm(142, 419, 428, 'hours_of_work');
    putTerm(117, 406, 453, 'overtime');
    putBaseline(124, 393, 446, c.leave_pay, 8);
    putBaseline(133, 381, 437, c.coverage_of_cba, 8);
    putBaseline(264, 368, 306, c.collective_bargaining_agreement || 'NONE', 8);

    const witness = formatWitnessDate(c.contract_date);
    putBaseline(366, 229, 62, witness.day, 7.5);
    putBaseline(432, 229, 82, witness.monthYear, 7.5);
    putBaseline(521, 229, 56, c.contract_place, 7.5);

    // The template's signature rules are 223 points wide, at y=169 and y=65.
    putBaseline(58.25, 175, 223.25, c.seafarer_signature_name, 8, { useBold: true, align: 'center' });
    putBaseline(329.5, 175, 223.25, c.employer_name, 8, { useBold: true, align: 'center' });

    putBaseline(190.4, 73, 223.25, c.approved_by_name, 8, { useBold: true, align: 'center' });
    // Cover the approval-date caption printed in the template.
    page.drawRectangle({ x: 263, y: 35, width: 86, height: 14, color: rgb(1, 1, 1) });

    if (allotmentTemplateBytes) {
        const details = salaryAllotmentDetails(c);
        const allotmentPdf = await PDFDocument.load(allotmentTemplateBytes);
        const [allotmentCover, allotmentReminder] = await pdf.copyPages(allotmentPdf, [0, 1]);
        const printableCharacters = new Set(font.getCharacterSet());

        const textOnAllotment = (value, x, y, size = 7.5, useBold = false, width = 155, preserveCase = false) => {
            const content = preserveCase
                ? Array.from(String(value ?? '').replace(/\s+/g, ' ').trim(), (character) =>
                    printableCharacters.has(character.codePointAt(0)) ? character : '?').join('')
                : upper(value);
            if (!content) return;

            const textFont = useBold ? bold : font;
            const textWidth = textFont.widthOfTextAtSize(content, size);

            allotmentCover.drawText(content, {
                x,
                y,
                size: size * Math.min(1, (width - 4) / textWidth),
                font: textFont,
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
        textOnAllotment(c.allotment_leave_sub, 170, 827, 8, false, 130);
        textOnAllotment(c.allotment_extra_allowance, 170, 814, 8, false, 130);
        textOnAllotment(c.allotment_extra_bonus, 170, 802, 8, false, 130);
        textOnAllotment(c.allotment_pay_onboard, 170, 789, 8, false, 130);
        textOnAllotment(formatDate(c.allotment_departure_date), 170, 777, 8, false, 130);

        const allotteeRows = [
            { nameY: 742, addressY: 724, contactY: 677, paymentY: 706, accountY: 688, bankY: 665 },
            { nameY: 624, addressY: 606, contactY: 559, paymentY: 589, accountY: 570, bankY: 547 },
            { nameY: 507, addressY: 489, contactY: 442, paymentY: 471, accountY: 453, bankY: 430 },
        ];

        allotteeRows.forEach((row, index) => {
            const suffix = index === 0 ? '' : `_${index + 1}`;
            const allotteeKey = `allottee${suffix}`;
            textOnAllotment(c[`${allotteeKey}_name`], 170, row.nameY, 8, true, 130);
            textOnAllotment(c[`${allotteeKey}_address`], 170, row.addressY, 7, false, 130);
            textOnAllotment(c[`${allotteeKey}_contact_details`], 170, row.contactY, 7.5, false, 130, true);
            textOnAllotment(c[`${allotteeKey}_relationship`], 394, row.nameY, 8);
            textOnAllotment(c[`allotment_amount${suffix}`], 394, row.addressY, 8);
            textOnAllotment(c[`${allotteeKey}_payment_thru`], 394, row.paymentY, 7.5, false, 155, true);
            textOnAllotment(c[`${allotteeKey}_account_number`], 394, row.accountY, 7);
            textOnAllotment(c[`${allotteeKey}_bank`], 394, row.bankY, 7);
        });

        textOnAllotment(details.allotment_seafarer_name, 65, 393, 8, true, 232);
        textOnAllotment(formatDate(c.allotment_date), 447, 251, 7.5, false, 100);

        pdf.addPage(allotmentCover);
        pdf.addPage(allotmentReminder);
    }

    return { bytes: await pdf.save(), warnings: [] };
}
