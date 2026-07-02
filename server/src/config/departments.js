// server/src/config/departments.js
// Insurance category -> responsible department mapping.
const CATEGORY_DEPARTMENT_MAP = {
    Motor: 'Motor Claims Department',
    Vehicle: 'Vehicle Insurance Department',
    Health: 'Health Claims Department',
    Life: 'Life Insurance Department',
    AC: 'Appliance Insurance Department',
    Fridge: 'Appliance Insurance Department',
    Other: 'General Review Department',
};

const CATEGORIES = Object.keys(CATEGORY_DEPARTMENT_MAP);

function getDepartmentForCategory(category) {
    return CATEGORY_DEPARTMENT_MAP[category] || CATEGORY_DEPARTMENT_MAP.Other;
}

module.exports = { CATEGORY_DEPARTMENT_MAP, CATEGORIES, getDepartmentForCategory };
