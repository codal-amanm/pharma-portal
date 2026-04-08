import { redirect } from "react-router";
import { requireLoggedInCustomer } from "../utils/requireCustomer";
import {
  getAllPrescriptions,
  getPatientPrescriptions,
  updatePrescriptionStatus,
} from "../utils/prescription.server";
import { ROLES, getUserRole, hasRole } from "../constants/roles";
import {
  calculatePrescriptionStats,
  processPrescriptionsForDisplay,
  getMedicationNames,
  styleCSS,
} from "../utils/prescription-helpers";

export async function loader({ request }) {
  const { liquid, customer, admin } = await requireLoggedInCustomer(request);

  // Authorization check
  if (!customer) {
    return redirect("/apps/prescriptions");
  }

  // Determine user role using helper function
  const role = getUserRole(customer);
  if (
    !role ||
    (!hasRole(customer, ROLES.DOCTOR) && !hasRole(customer, ROLES.PATIENT))
  ) {
    return redirect("/apps/prescriptions");
  }

  // Render doctor dashboard
  if (role === ROLES.DOCTOR) {
    // Fetch and process prescriptions for doctor
    const allPrescriptions = await getAllPrescriptions(admin);
    const prescriptions = [...allPrescriptions].reverse();
    const stats = calculatePrescriptionStats(prescriptions);
    const processedPrescriptions =
      processPrescriptionsForDisplay(prescriptions);

    // Read success param from query string
    let successMessage = null;
    const url = new URL(request.url);
    const success = url.searchParams.get("success");
    if (success === "created") {
      successMessage = "Prescription created successfully.";
    }

    return liquid(
      `${styleCSS()}
      <div class="rx-dashboard">
            <header class="rx-header">
              <div>
                <h1>📋 Prescription Dashboard</h1>
                <p class="user-info">
                  Logged in as <strong>{{customer.email}}</strong>
                  <span class="badge-role">${role === ROLES.DOCTOR ? "Doctor" : "Patient"}</span>
                </p>
              </div>
              <a href="/apps/prescriptions/create" class="button btn-create">
                <span>➕</span> <span>Create New Prescription</span>
              </a>
            </header>

            ${successMessage ? `<div class="alert alert-success">${successMessage}</div>` : ""}

            <div class="rx-stats">
              <div class="stat-card">
                <div class="stat-icon">📊</div>
                <div class="stat-number">${stats.total}</div>
                <div class="stat-label">Total Prescriptions</div>
              </div>
              <div class="stat-card">
                <div class="stat-icon">⏳</div>
                <div class="stat-number">${stats.pending}</div>
                <div class="stat-label">Pending</div>
              </div>
              <div class="stat-card">
                <div class="stat-icon">✅</div>
                <div class="stat-number">${stats.completed}</div>
                <div class="stat-label">Completed</div>
              </div>
            </div>

            ${
              processedPrescriptions.length > 0
                ? `
              <div class="rx-table-container">
                <table class="rx-table">
                  <thead>
                    <tr>
                      <th>ID</th>
                      <th>Patient</th>
                      <th>Medication</th>
                      <th>Dosage</th>
                      <th>Status</th>
                      <th>Created</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${processedPrescriptions
                      .map(
                        (rx) => `
                      <tr>
                        <td><code class="rx-id">${rx.id}</code></td>
                        <td>
                          <div class="patient-info">
                            <div class="patient-email">${rx.patientEmail}</div>
                          </div>
                        </td>
                        <td><strong>${rx.medication}</strong></td>
                        <td>${rx.dosage}</td>
                        <td>
                          <span class="status-badge ${rx.statusClass}">
                            ${rx.status}
                          </span>
                        </td>
                        <td>${rx.formattedDate}</td>
                        <td>
                        <div class="action-buttons">
                          <button
                            class="btn-action btn-complete"
                            onclick="updateStatus('${rx.draftOrderId}', 'COMPLETED')"
                            ${rx.isDisabled ? "disabled" : ""}
                          >
                            ✔ Complete
                          </button>
                        </div>
                      </td>
                      </tr>
                    `,
                      )
                      .join("")}
                  </tbody>
                </table>
              </div>
            `
                : `<div class="rx-empty">
                <div class="empty-icon">📭</div>
                <h3>No prescriptions yet</h3>
                <p>Create your first prescription to get started.</p>
                <a href="/apps/prescriptions/create" class="button text-center inline-block">
                  Create Prescription
                </a>
              </div>`
            }
          </div>
          <script>
            async function updateStatus(draftOrderId, status) {
              if (!draftOrderId || !status) return;

              const confirmed = confirm("Are you sure you want to mark this prescription as " + status + "?");
              if (!confirmed) return;

              const formData = new FormData();
              formData.append("_action", "update_status");
              formData.append("draft_order_id", draftOrderId);
              formData.append("status", status);

              try {
                const response = await fetch(window.location.pathname, {
                  method: "POST",
                  body: formData,
                });

                const result = await response.json();

                if (!response.ok || result.error) {
                  alert(result.error || "Failed to update status.");
                  return;
                }

                // Reload dashboard to reflect changes
                window.location.reload();
              } catch (error) {
                console.error("Status update failed:", error);
                alert("Something went wrong while updating the status.");
              }
            }
          </script>
        `,
      { customer },
    );
  }

  // Render patient dashboard
  if (role === ROLES.PATIENT) {
    const patientPrescriptions = await getPatientPrescriptions(
      admin,
      customer.id,
    );
    const processedPatientPrescriptions =
      processPrescriptionsForDisplay(patientPrescriptions);

    return liquid(
      `${styleCSS()}
      <div class="rx-patient-portal">
        <header class="rx-header">
          <div>
            <h1>💊 My Prescriptions</h1>
            <p class="user-info">
              Patient: <strong>{{ customer.email }}</strong>
            </p>
          </div>
        </header>
        ${
          processedPatientPrescriptions.length > 0
            ? `
          <div class="rx-cards">
            ${processedPatientPrescriptions
              .map(
                (rx) => `
              <div class="rx-card">
                <div class="rx-card-header">
                  <div class="card-title">
                    <h3>Prescription ${rx.id}</h3>
                    <p class="card-date">Created: ${rx.formattedDateLong}</p>
                  </div>
                  <span class="status-badge ${rx.statusClass}">
                    ${rx.status}
                  </span>
                </div>

                <div class="rx-card-body">
                  <div class="rx-field">
                    <div class="field-icon">💊</div>
                    <div class="field-content">
                      <div class="field-label">Medication</div>
                      <div class="field-value">${getMedicationNames(rx.products)}</div>
                    </div>
                  </div>

                  <div class="rx-field">
                    <div class="field-icon">⚖️</div>
                    <div class="field-content">
                      <div class="field-label">Dosage</div>
                      <div class="field-value">${rx.dosage}</div>
                    </div>
                  </div>

                  ${
                    rx.products && rx.products.length > 0
                      ? `
                    <div class="rx-field">
                      <div class="field-icon">📦</div>
                      <div class="field-content">
                        <div class="field-label">Products Included</div>
                        <div class="products-list">
                          ${rx.products
                            .map(
                              (product) => `
                            <div class="product-item">
                              <span class="product-name">${product.title}</span>
                              <span class="product-qty">Qty: ${product.quantity}</span>
                            </div>
                          `,
                            )
                            .join("")}
                        </div>
                      </div>
                    </div>
                  `
                      : ""
                  }

                  ${
                    rx.instructions
                      ? `
                    <details class="rx-instructions">
                      <summary>📋 View Instructions</summary>
                      <div class="instructions-content">
                        ${rx.instructions}
                      </div>
                    </details>
                  `
                      : ""
                  }
                </div>
              </div>
            `,
              )
              .join("")}
          </div>
        `
            : `
          <div class="rx-empty">
            <div class="empty-icon">📭</div>
            <h3>No Prescriptions Found</h3>
            <p>You don't have any prescriptions yet.</p>
            <p class="empty-help">
              If you're expecting a prescription, please contact your healthcare provider.
            </p>
          </div>
        `
        }
      </div>
    `,
      { customer },
    );
  }
}
/**
 * ACTION: Handle POST requests
 */
export async function action({ request }) {
  const { customer, admin } = await requireLoggedInCustomer(request);

  if (!customer) {
    return new Response(JSON.stringify({ error: "Not authenticated" }), {
      status: 401,
      headers: { "Content-Type": "application/json" },
    });
  }

  const formData = await request.formData();
  const actionType = formData.get("_action");

  // Handle status update
  if (actionType === "update_status") {
    const draftOrderId = formData.get("draft_order_id");
    const status = formData.get("status");

    if (!draftOrderId || !status) {
      return new Response(
        JSON.stringify({ error: "Missing required fields" }),
        {
          status: 400,
          headers: { "Content-Type": "application/json" },
        },
      );
    }

    const result = await updatePrescriptionStatus(admin, draftOrderId, status);

    if (result.error) {
      return new Response(JSON.stringify({ error: result.error }), {
        status: 400,
        headers: { "Content-Type": "application/json" },
      });
    }

    return new Response(
      JSON.stringify({ success: true, message: "Status updated successfully" }),
      {
        status: 200,
        headers: { "Content-Type": "application/json" },
      },
    );
  }

  // No default action - return error for unknown actions
  return new Response(JSON.stringify({ error: "Invalid action type" }), {
    status: 400,
    headers: { "Content-Type": "application/json" },
  });
}
