const normalize = (text) => String(text ?? '').toLowerCase().replace(/[^a-z0-9]/g, '');
const recent = (rows = []) => [...rows].sort((a, b) => (Date.parse(b.created_at) || 0) - (Date.parse(a.created_at) || 0) || (b.id || 0) - (a.id || 0));
const find = (rows, names) => recent(rows).find((row) => names.some((name) => normalize(row.name) === normalize(name))) || {};
const date = (value) => value ? String(value).slice(0, 10).split('-').reverse().join(':') : '';

const STCW_NAMES = [
    ['Basic Safety Training'], ['Personal Survival Techniques'], ['Proficiency in Survival Crafts & Rescue Boats'],
    ['Basic / Advanced Fire Fighting'], ['Basic First Aid / Medical Care / Medical First Aid'], ['Personal Safety & Social Responsibility'],
    ['Automatic Radar Plotting Aid [ARPA]', 'ARPA'], ['Radar Observer Course [ROC]', 'ROC'], ['Ships Security Awareness / Officer'],
    ['ECDIS'], ['Bridge/Engine resource management'], ['DP Certificate / Maintenance'],
];
const OFFSHORE_NAMES = [['BOSIET - OPITO'], ['H2S - OPITO'], ['HERTM - OPITO'], ['HEUET - OPITO', 'HUET - OPITO']];
const DECK_KEYS = [
    'vessel_name', 'charterer', 'area_of_operation', 'dp_operation_hours', 'supply', 'dsv', 'survey',
    'anchor_type', 'anchor_weight', 'barges', 'rig_move', 'propelled', 'non_propelled',
];

export function readZmiApplication(client) {
    const travel = client.travel_documents || [];
    const certificates = [
        ...(client.certifications || []), ...(client.proficiency || []), ...(client.additional_stcw_certificates || []),
        ...(client.gmdss_certificates || []), ...(client.other_certificates || []), ...(client.offshore_training_certificates || []),
    ];
    const certificateRows = (names) => names.map((aliases) => ({
        ...find(certificates, aliases),
        name: aliases[0],
    }));
    const flags = client.flag_documents || [];
    const legacySizes = String(client.coverall_shoe_size || '').split(/[,/]/).map((value) => value.trim());

    return {
        name: [client.last_name, client.first_name, client.middle_name].filter(Boolean).join(', ') || client.name,
        passport: travel.find((row) => row.document_type === 'passport') || {},
        book: travel.find((row) => row.document_type === 'seamans_book') || {},
        coc: recent(client.certifications || [])[0] || {},
        gmdss: recent(client.gmdss_certificates || [])[0] || {},
        boilerSuit: client.boiler_suit_size || legacySizes[0],
        safetyShoe: client.safety_shoe_size || legacySizes[1],
        status: normalize(client.status),
        stVincent: find(flags, ['St. Vincent', 'Saint Vincent']),
        panama: find(flags, ['Panama']),
        stcw: certificateRows(STCW_NAMES),
        offshore: certificateRows(OFFSHORE_NAMES),
        employers: recent(client.employment_history || []).slice(0, 2),
        sea: [...(client.sea_service || [])].sort((a, b) => (Date.parse(b.to_date) || 0) - (Date.parse(a.to_date) || 0)),
        deck: client.deck_officer_experience || [],
    };
}

export function seaServiceValues(row) {
    return [
        row.vessel_name, row.ship_owner_manager_contact, row.position, row.type_imo_number, row.propulsion_type,
        row.flag, row.area_of_operation, row.grt, row.main_engine_type_model,
        Number.isFinite(Number(row.main_engine_kw)) && row.main_engine_kw ? (Number(row.main_engine_kw) * 1.34102209).toFixed(0) : '',
        row.bollard_pull, date(row.from_date), date(row.to_date),
        [row.duration_days, row.duration_months].filter((value) => value !== null && value !== undefined && value !== '').join(' : '),
    ];
}

export function deckExperienceValues(row) {
    return DECK_KEYS.map((key) => row[key]);
}

// Convert uploaded image formats (including WebP) to PNG for PDF and Word embedding.
export async function loadZmiPhoto(avatar) {
    const response = await fetch(`/storage/${avatar}`);
    if (!response.ok) throw new Error('Unable to load the seafarer photo.');
    const bitmap = await createImageBitmap(await response.blob());
    try {
        const canvas = document.createElement('canvas');
        const scale = Math.min(1, 1200 / Math.max(bitmap.width, bitmap.height));
        canvas.width = Math.max(1, Math.round(bitmap.width * scale));
        canvas.height = Math.max(1, Math.round(bitmap.height * scale));
        canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
        const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
        if (!blob) throw new Error('Unable to prepare the seafarer photo.');
        return { bytes: await blob.arrayBuffer(), width: canvas.width, height: canvas.height };
    } finally {
        bitmap.close();
    }
}
