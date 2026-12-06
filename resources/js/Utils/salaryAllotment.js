export function seafarerFullName(seafarer) {
    if (!seafarer) return '';

    return [seafarer.first_name, seafarer.middle_name, seafarer.last_name]
        .filter(Boolean).join(' ') || seafarer.name || '';
}

export const allotmentFieldsByContractField = {
    seafarer_name: 'allotment_seafarer_name',
    position: 'allotment_position',
    vessel_name: 'allotment_vessel_name',
    basic_monthly_salary: 'allotment_monthly_salary',
};

function firstFilled(...values) {
    return values.find((value) => value != null && String(value).trim() !== '') ?? '';
}

export function salaryAllotmentDetails(contract, seafarer = contract.client) {
    return {
        allotment_seafarer_name: firstFilled(contract.seafarer_name, seafarerFullName(seafarer), contract.allotment_seafarer_name),
        allotment_position: firstFilled(contract.position, seafarer?.current_position, contract.allotment_position),
        allotment_vessel_name: firstFilled(contract.vessel_name, contract.allotment_vessel_name),
        allotment_monthly_salary: firstFilled(contract.basic_monthly_salary, contract.allotment_monthly_salary),
        overtime: firstFilled(contract.overtime),
        leave_pay: firstFilled(contract.leave_pay),
        date_of_birth: firstFilled(contract.date_of_birth, seafarer?.date_of_birth),
        place_of_birth: firstFilled(contract.place_of_birth, seafarer?.place_of_birth),
        permanent_address: firstFilled(contract.permanent_address, seafarer?.current_home_address),
        sss_no: seafarer?.sss_no,
        philhealth_no: seafarer?.philhealth_no,
        pagibig_no: seafarer?.pagibig_no,
    };
}
