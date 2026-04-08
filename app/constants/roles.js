/**
 * User role constants
 */
export const ROLES = {
    DOCTOR: "doctor",
    PATIENT: "patient",
};

/**
 * Prescription status constants
 */
export const PRESCRIPTION_STATUS = {
    OPEN: "OPEN",
    APPROVED: "APPROVED",
    REJECTED: "REJECTED",
    COMPLETED: "COMPLETED",
};

/**
 * Get user role from customer tags
 * @param {Object} customer - Customer object with tags
 * @returns {string|null} - Role name or null
 */
export function getUserRole(customer) {
    if (!customer?.tags) return null;
    return customer.tags.find((tag) =>
        Object.values(ROLES).includes(tag)
    ) || null;
}

/**
 * Check if customer has a specific role
 * @param {Object} customer - Customer object with tags
 * @param {string} role - Role to check
 * @returns {boolean}
 */
export function hasRole(customer, role) {
    return customer?.tags?.includes(role) || false;
}
