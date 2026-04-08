/**
 * Prescription helper utilities
 */

/**
 * Calculate prescription statistics in a single pass
 * @param {Array} prescriptions - Array of prescription objects
 * @returns {Object} Statistics object
 */
export function calculatePrescriptionStats(prescriptions) {
    return prescriptions.reduce(
        (acc, prescription) => {
            acc.total++;
            if (prescription.status === "OPEN") acc.pending++;
            if (prescription.status === "COMPLETED") acc.completed++;
            if (prescription.status === "APPROVED") acc.approved++;
            if (prescription.status === "REJECTED") acc.rejected++;
            return acc;
        },
        { total: 0, pending: 0, completed: 0, approved: 0, rejected: 0 }
    );
}

/**
 * Format date for display
 * @param {string|Date} date - Date to format
 * @param {string} format - Format type: 'short' (default) or 'long'
 * @returns {string} Formatted date string
 */
export function formatDate(date, format = 'short') {
    const dateObj = new Date(date);

    if (format === 'long') {
        return dateObj.toLocaleDateString("en-US", {
            year: "numeric",
            month: "long",
            day: "numeric",
        });
    }

    return dateObj.toLocaleDateString();
}

/**
 * Format date with full month name (legacy support)
 * @param {string|Date} date - Date to format
 * @returns {string} Formatted date string
 * @deprecated Use formatDate(date, 'long') instead
 */
export function formatDateLong(date) {
    return formatDate(date, 'long');
}

/**
 * Pre-process prescriptions for rendering
 * @param {Array} prescriptions - Array of prescription objects
 * @returns {Array} Processed prescriptions
 */
export function processPrescriptionsForDisplay(prescriptions) {
    return prescriptions.map((rx) => ({
        ...rx,
        formattedDate: formatDate(rx.createdAt),
        formattedDateLong: formatDateLong(rx.createdAt),
        statusClass: `status-${rx.status.toLowerCase()}`,
        isDisabled: rx.status === "COMPLETED" || rx.status === "REJECTED",
    }));
}

/**
 * Get medication names from products
 * @param {Array} products - Array of product objects
 * @returns {string} Comma-separated medication names
 */
export function getMedicationNames(products) {
    if (!products || products.length === 0) return "";
    return products.map((product) => product.title).join(", ");
}



export function styleCSS() {
    return `<style>
        /* Prescription Dashboard Styles */
        * {
        box-sizing: border-box;
        }

        body {
        font-family:
            -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
        }

        .block {
        display: block !important;
        }

        .inline-block {
        display: inline-block !important;
        }

        /* Dashboard Layout */
        .rx-dashboard {
        max-width: 1200px;
        margin: 0 auto;
        padding: 30px 20px;
        }

        /* Header */
        .rx-header {
        display: flex;
        justify-content: space-between;
        align-items: flex-start;
        margin-bottom: 30px;
        gap: 20px;
        }

        .rx-header h1 {
        margin: 0 0 8px;
        font-size: 28px;
        color: #111827;
        }

        .user-info {
        color: #6b7280;
        margin: 0;
        display: flex;
        align-items: center;
        gap: 10px;
        }

        .badge-role {
        display: inline-block;
        padding: 2px 10px;
        background: #dbeafe;
        color: #1e40af;
        border-radius: 12px;
        font-size: 12px;
        font-weight: 500;
        }

        /* Buttons */
        .btn-create {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        }

        .btn-create:hover {
        background: #4a5bb0;
        }

        .btn-create span {
        font-size: 18px;
        }

        .btn-primary {
        display: inline-block;
        padding: 12px 24px;
        background: #a42325;
        color: white;
        text-decoration: none;
        border-radius: 6px;
        font-weight: 500;
        transition: background 0.2s;
        }

        .btn-primary:hover {
        background: #4a5bb0;
        }

        /* Alerts */
        .alert {
        padding: 12px 20px;
        border-radius: 6px;
        margin-bottom: 20px;
        }

        .alert-success {
        background: #d1fae5;
        color: #065f46;
        border: 1px solid #a7f3d0;
        }

        /* Statistics Cards */
        .rx-stats {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
        gap: 20px;
        margin-bottom: 30px;
        }

        .stat-card {
        background: white;
        padding: 24px;
        border-radius: 8px;
        box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
        text-align: center;
        transition:
            transform 0.2s,
            box-shadow 0.2s;
        }

        .stat-card:hover {
        transform: translateY(-2px);
        box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
        }

        .stat-icon {
        font-size: 32px;
        margin-bottom: 10px;
        }

        .stat-number {
        display: block;
        font-size: 36px;
        font-weight: bold;
        color: #a42325;
        margin-bottom: 5px;
        }

        .stat-label {
        color: #6b7280;
        font-size: 14px;
        }

        /* Table */
        .rx-table-container {
        background: white;
        border-radius: 8px;
        box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
        overflow: hidden;
        }

        .rx-table {
        width: 100%;
        border-collapse: collapse;
        }

        .rx-table th,
        .rx-table td {
        padding: 16px;
        text-align: left;
        border-bottom: 1px solid #f3f4f6;
        }

        .rx-table th {
        background: #f9fafb;
        font-weight: 600;
        color: #374151;
        font-size: 12px;
        text-transform: uppercase;
        letter-spacing: 0.5px;
        }

        .rx-table tbody tr:hover {
        background: #f9fafb;
        }

        .rx-table tbody tr:last-child td {
        border-bottom: none;
        }

        .rx-id {
        background: #f3f4f6;
        padding: 4px 8px;
        border-radius: 4px;
        font-size: 13px;
        font-family: "Monaco", "Courier New", monospace;
        }

        .patient-info {
        display: flex;
        flex-direction: column;
        }

        .patient-email {
        color: #111827;
        font-weight: 500;
        }

        /* Status Badges */
        .status-badge {
        display: inline-block;
        padding: 4px 12px;
        border-radius: 12px;
        font-size: 12px;
        font-weight: 500;
        text-transform: capitalize;
        color: white;
        }

        .status-open {
        background: #fef3c7;
        color: #92400e;
        }

        .status-approved {
        background: #d1fae5;
        color: #065f46;
        }

        .status-rejected {
        background: #fee2e2;
        color: #991b1b;
        }

        .status-completed {
        background: #e0e7ff;
        color: #3730a3;
        }

        /* Action Buttons */
        .action-buttons {
        display: flex;
        gap: 6px;
        flex-wrap: wrap;
        }

        .btn-action {
        padding: 6px 12px;
        border: none;
        border-radius: 4px;
        font-size: 12px;
        font-weight: 500;
        cursor: pointer;
        transition:
            opacity 0.2s,
            transform 0.1s;
        white-space: nowrap;
        }

        .btn-action:hover:not(:disabled) {
        opacity: 0.9;
        transform: translateY(-1px);
        }

        .btn-action:active:not(:disabled) {
        transform: translateY(0);
        }

        .btn-action:disabled {
        opacity: 0.5;
        cursor: not-allowed;
        }

        .btn-approve {
        background: #d1fae5;
        color: #065f46;
        }

        .btn-approve:hover:not(:disabled) {
        background: #a7f3d0;
        }

        .btn-reject {
        background: #fee2e2;
        color: #991b1b;
        }

        .btn-reject:hover:not(:disabled) {
        background: #fecaca;
        }

        .btn-complete {
        background: #e0e7ff;
        color: #3730a3;
        }

        .btn-complete:hover:not(:disabled) {
        background: #c7d2fe;
        }

        /* Empty State */
        .rx-empty {
        text-align: center;
        padding: 80px 20px;
        background: white;
        border-radius: 8px;
        box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
        }

        .empty-icon {
        font-size: 64px;
        margin-bottom: 20px;
        }

        .rx-empty h3 {
        margin: 0 0 10px;
        color: #111827;
        }

        .rx-empty p {
        color: #6b7280;
        margin-bottom: 30px;
        }

        /* Patient Portal Styles */
        .rx-patient-portal {
        max-width: 900px;
        margin: 0 auto;
        padding: 30px 20px;
        }

        .rx-patient-portal .rx-header {
        margin-bottom: 30px;
        }

        .rx-patient-portal .rx-header h1 {
        margin: 0 0 8px;
        font-size: 28px;
        color: #111827;
        }

        .rx-patient-portal .user-info {
        color: #6b7280;
        margin: 0;
        }

        .rx-cards {
        display: grid;
        gap: 24px;
        }

        .rx-card {
        background: white;
        border-radius: 12px;
        box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
        overflow: hidden;
        transition:
            transform 0.2s,
            box-shadow 0.2s;
        }

        .rx-card:hover {
        transform: translateY(-2px);
        box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
        }

        .rx-card-header {
        background: linear-gradient(135deg, #a42325 0%, #a42325 100%);
        padding: 20px 24px;
        display: flex;
        justify-content: space-between;
        align-items: flex-start;
        gap: 20px;
        }

        .card-title h3 {
        margin: 0 0 4px;
        font-size: 18px;
        color: white;
        }

        .card-date {
        margin: 0;
        font-size: 13px;
        color: rgba(255, 255, 255, 0.8);
        }

        .rx-card-body {
        padding: 24px;
        }

        .rx-field {
        display: flex;
        align-items: flex-start;
        gap: 16px;
        padding: 16px 0;
        border-bottom: 1px solid #f3f4f6;
        }

        .rx-field:last-child {
        border-bottom: none;
        padding-bottom: 0;
        }

        .field-icon {
        font-size: 24px;
        flex-shrink: 0;
        }

        .field-content {
        flex: 1;
        }

        .field-label {
        font-size: 12px;
        color: #6b7280;
        text-transform: uppercase;
        letter-spacing: 0.5px;
        margin-bottom: 4px;
        }

        .field-value {
        font-size: 16px;
        color: #111827;
        font-weight: 500;
        }

        .rx-instructions {
        margin-top: 20px;
        padding-top: 20px;
        border-top: 1px solid #f3f4f6;
        }

        .rx-instructions summary {
        cursor: pointer;
        color: #5c6ac4;
        font-weight: 500;
        padding: 10px;
        border-radius: 6px;
        transition: background 0.2s;
        }

        .rx-instructions summary:hover {
        background: #f9fafb;
        }

        .instructions-content {
        margin-top: 12px;
        padding: 16px;
        background: #f9fafb;
        border-radius: 6px;
        border-left: 3px solid #5c6ac4;
        line-height: 1.6;
        color: #374151;
        }

        /* Patient Portal Status Badges */
        .rx-patient-portal .status-badge {
        display: inline-block;
        padding: 6px 14px;
        border-radius: 16px;
        font-size: 12px;
        font-weight: 600;
        text-transform: uppercase;
        letter-spacing: 0.5px;
        white-space: nowrap;
        color: #ffffff;
        }

        .rx-patient-portal .status-open,
        .rx-patient-portal .status-approved,
        .rx-patient-portal .status-rejected,
        .rx-patient-portal .status-completed {
        background: rgba(255, 255, 255, 0.3);
        color: white;
        border: 1px solid rgba(255, 255, 255, 0.5);
        }

        .rx-patient-portal .rx-empty {
        text-align: center;
        padding: 80px 20px;
        background: white;
        border-radius: 12px;
        box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
        }

        .rx-patient-portal .rx-empty h3 {
        margin: 0 0 10px;
        color: #111827;
        font-size: 22px;
        }

        .rx-patient-portal .rx-empty p {
        color: #6b7280;
        margin-bottom: 10px;
        }

        .empty-help {
        font-size: 14px;
        color: #9ca3af;
        }

        .products-list {
        display: flex;
        flex-direction: column;
        gap: 8px;
        margin-top: 8px;
        }

        .product-item {
        display: flex;
        justify-content: space-between;
        align-items: center;
        padding: 8px 12px;
        background: #f9fafb;
        border-radius: 4px;
        border-left: 3px solid #5c6ac4;
        }

        .product-name {
        color: #374151;
        font-weight: 500;
        }

        .product-qty {
        color: #6b7280;
        font-size: 13px;
        }

        /* Responsive Design */
        @media (max-width: 768px) {
        .rx-header {
            flex-direction: column;
        }

        .btn-create {
            width: 100%;
            justify-content: center;
        }

        .rx-table-container {
            overflow-x: auto;
        }

        .rx-table {
            min-width: 600px;
        }

        .rx-card-header {
            flex-direction: column;
            gap: 12px;
        }

        .status-badge {
            align-self: flex-start;
        }
        }
    </style>`;
}