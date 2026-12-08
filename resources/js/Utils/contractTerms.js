export const contractTermUnits = {
    duration: 'MONTHS',
    basic_monthly_salary: '/mo.',
    hours_of_work: '/mo.',
    overtime: 'hours/week',
};

export function formatContractTerm(key, contract) {
    const text = String(contract[key] ?? '').trim().toUpperCase();
    const unit = contractTermUnits[key];

    if (!text || !unit) return text;
    if (key === 'duration' && !/^\d+$/.test(text)) return text;

    const suffix = unit.toUpperCase();
    const amount = text.endsWith(suffix) ? text.slice(0, -suffix.length).trimEnd() : text;

    const currency = key === 'basic_monthly_salary' ? contract.currency : null;

    return currency ? `${currency} ${amount} ${unit}` : `${amount} ${unit}`;
}
