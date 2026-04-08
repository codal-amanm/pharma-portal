import { redirect } from "react-router";
import { requireLoggedInCustomer } from "../utils/requireCustomer";

import { createPrescription } from "../utils/prescription.server";

// Constants
const DEBOUNCE_DELAY_MS = 300;

export async function loader({ request }) {
  const { liquid, customer, admin } = await requireLoggedInCustomer(request);

  if (!customer) {
    return redirect("/apps/prescriptions");
  }

  const url = new URL(request.url);
  const q = url.searchParams.get("q") || "";

  let products = [];

  const isFetch = request.headers.get("X-Requested-With") === "fetcher";

  const response = await admin.graphql(
    `query ($query: String!) {
      products(first: 50, query: $query) {
        nodes {
          id
          title
          variants(first: 1) {
            nodes {
              id
            }
          }
        }
      }
    }
    `,
    {
      variables: {
        query: q ? `title:*${q}* AND tag:medicine` : "tag:medicine",
      },
    },
  );

  const data = await response.json();

  products = data?.data?.products?.nodes || [];

  if (isFetch) {
    return new Response(renderResults(products), {
      headers: { "Content-Type": "text/html" },
    });
  }

  /* ---------------------------------- */
  /* Render helpers                     */
  /* ---------------------------------- */

  return liquid(`
        <div class="rx-create">
          <header class="rx-header">
            <div>
              <p class="breadcrumb">
                <a href="/apps/prescriptions/dashboard">← Back to Dashboard</a>
              </p>
              <h1>➕ Create New Prescription</h1>
            </div>
          </header>

          <div class="form-container">
            <form method="POST" action="/apps/prescriptions/create" class="rx-form">
              <div class="form-section">
                <h2>Patient Information</h2>

                <div class="form-group">
                  <label for="patient_email">
                    Patient Email <span class="required">*</span>
                  </label>
                  <input
                    type="email"
                    id="patient_email"
                    name="patient_email"
                    required
                    placeholder="patient@example.com"
                    class="contact-form__input"
                  />
                  <small class="form-help">
                    Enter the email address of the patient (must be a registered customer)
                  </small>
                </div>
              </div>

              <div class="form-section">
                <h2>Prescription Details</h2>

                <div class="form-group">
                  <label>
                    Medication <span class="required">*</span>
                  </label>

                  <div class="product-search">
                    <input
                      type="text"
                      id="medication"
                      name="medication"
                      placeholder="Search product or pick from list…"
                      autocomplete="off"
                      class="contact-form__input"
                    />

                    <div id="selected-medications" class="selected-items"></div>

                      <input
                        type="hidden"
                        id="medication_variant_ids"
                        name="medication_variant_ids"
                      />


                    <ul
                      id="medication-results"
                      class="search-results"
                    >
                      ${renderResults(products)}
                    </ul>
                  </div>
                </div>

                <div class="form-group">
                  <label for="dosage">
                    Dosage <span class="required">*</span>
                  </label>
                  <input
                    type="text"
                    id="dosage"
                    name="dosage"
                    required
                    placeholder="e.g., 500mg twice daily"
                    class="contact-form__input"
                  />
                </div>

                <div class="form-group">
                  <label for="instructions">
                    Instructions
                  </label>
                  <textarea
                    id="instructions"
                    name="instructions"
                    rows="5"
                    placeholder="Additional instructions for the patient (e.g., take with food, complete full course, etc.)"
                    class="contact-form__input contact-form__input--textarea"
                  ></textarea>
                </div>
              </div>

              <div class="form-actions">
                <button type="submit" class="button">
                  Create Prescription
                </button>
                <a href="/apps/prescriptions/dashboard" class="btn-cancel button">
                  Cancel
                </a>
              </div>
            </form>
          </div>
        </div>
        ${clientScript()}
        <style>
          .rx-create {
            max-width: 700px;
            margin: 0 auto;
            padding: 30px 20px;
          }

          .rx-header {
            margin-bottom: 30px;
          }

          .rx-header h1 {
            margin: 0 0 8px;
            font-size: 28px;
            color: #111827;
          }

          .breadcrumb {
            margin-bottom: 20px;
          }

          .breadcrumb a {
            color: #a42325;
            text-decoration: none;
            font-size: 14px;
          }

          .breadcrumb a:hover {
            text-decoration: underline;
          }

          .form-container {
            background: white;
            box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
            padding: 30px;
          }

          .form-section {
            margin-bottom: 30px;
            padding-bottom: 30px;
            border-bottom: 1px solid #e5e7eb;
          }

          .form-section:last-of-type {
            border-bottom: none;
          }

          .form-section h2 {
            margin: 0 0 20px;
            font-size: 18px;
            color: #374151;
          }

          .form-group {
            margin-bottom: 20px;
          }

          .form-group:last-child {
            margin-bottom: 0;
          }

          .form-group label {
            display: block;
            margin-bottom: 8px;
            font-weight: 500;
            color: #374151;
            font-size: 14px;
          }

          .required {
            color: #dc2626;
          }



          .form-help {
            display: block;
            margin-top: 6px;
            color: #6b7280;
            font-size: 13px;
          }

          textarea.contact-form__input {
            resize: vertical;
            min-height: 100px;
          }
          .selected-items {
            display: flex;
            flex-wrap: wrap;
            gap: 6px;
            margin-top: 10px;
            margin-bottom: 6px;
          }

          .selected-item {
            background: #f3f4f6;
            border-radius: 4px;
            padding: 4px 8px;
            font-size: 13px;
            display: flex;
            align-items: center;
            gap: 6px;
          }

          .selected-item button {
            background: none;
            border: none;
            cursor: pointer;
            font-size: 14px;
            line-height: 1;
            color: #6b7280;
          }

          .contact-form__input::placeholder {
            color: #c9cacd;
          }

          .form-actions {
            display: flex;
            gap: 12px;
            margin-top: 30px;
            padding-top: 20px;
            border-top: 1px solid #e5e7eb;
          }



          .btn-cancel {
            color: #6b7280;
            text-decoration: none;
            font-weight: 500;
            transition: background 0.2s;
            background: transparent;
          }

          .btn-cancel:hover {
            background: #f3f4f6;
          }

          @media (max-width: 768px) {
            .form-actions {
              flex-direction: column-reverse;
            }

            .btn-cancel {
              width: 100%;
              text-align: center;
            }
          }
          .product-search { position: relative; }

          .search-results {
            position: absolute;
            top: 100%;
            left: 0;
            right: 0;
            background: white;
            border: 1px solid #e5e7eb;
            max-height: 220px;
            overflow-y: auto;
            list-style: none;
            padding: 0;
            margin: 4px 0 0;
            z-index: 20;
            display: none;
          }

          .search-results li {
            padding: 8px 10px;
            cursor: pointer;
            border-bottom: 1px solid #f3f4f6;
          }

          .search-results li.loading {
            color: #6b7280;
            font-style: italic;
            cursor: default;
          }

          .search-results li:hover {
            background: #f9fafb;
          }

          .search-results li.empty {
            color: #6b7280;
            cursor: default;
          }
        </style>
      `);
}

function renderResults(products) {
  if (!products.length) {
    return `<li class="empty">No products found</li>`;
  }

  return products
    .map((p) => {
      const variantId = p.variants?.nodes?.[0]?.id || "";

      return `
        <li
          data-variant-id="${variantId}"
          data-title="${escapeHtml(p.title)}"
        >
        ${escapeHtml(p.title)}
      </li>
    `;
    })
    .join("");
}
function clientScript() {
  return `
  <script>
    (function () {
      const input = document.getElementById("medication");
      const results = document.getElementById("medication-results");
      const selectedBox = document.getElementById("selected-medications");
      const hiddenInput = document.getElementById("medication_variant_ids");

      if (!input || !results || !selectedBox || !hiddenInput) return;

      let debounceTimer = null;
      let isLoading = false;
      const selected = new Map(); // variantId -> title
      const DEBOUNCE_DELAY = ${DEBOUNCE_DELAY_MS};

      function syncHiddenInput() {
        hiddenInput.value = Array.from(selected.keys()).join(",");
      }

      function showLoader() {
        results.innerHTML =
          '<li class="loading">Loading products…</li>';
        results.style.display = "block";
      }

      async function runLoader(query) {
        isLoading = true;
        showLoader();

        const url = new URL(window.location.href);
        query
          ? url.searchParams.set("q", query)
          : url.searchParams.delete("q");

        try {
          const res = await fetch(url.toString(), {
            headers: { "X-Requested-With": "fetcher" }
          });

          if (!res.ok) {
            throw new Error('Failed to fetch products');
          }

          results.innerHTML = await res.text();
          results.style.display = "block";
          bindClicks();
        } catch (error) {
          results.innerHTML = '<li class="empty">Error loading products. Please try again.</li>';
          results.style.display = "block";
        } finally {
          isLoading = false;
        }
      }

      function renderSelected() {
        selectedBox.innerHTML = "";

        selected.forEach((title, variantId) => {
          const tag = document.createElement("div");
          tag.className = "selected-item";
          tag.innerHTML = \`
            <span>\${title}</span>
            <button type="button" data-id="\${variantId}">×</button>
          \`;

          tag.querySelector("button").onclick = () => {
            selected.delete(variantId);
            syncHiddenInput();
            renderSelected();
          };

          selectedBox.appendChild(tag);
        });
      }

      function bindClicks() {
        results.querySelectorAll("li[data-variant-id]").forEach((li) => {
          li.onclick = () => {
            const variantId = li.dataset.variantId;
            const title = li.dataset.title;

            if (!variantId) return;

            if (!selected.has(variantId)) {
              selected.set(variantId, title);
              syncHiddenInput();
              renderSelected();
            }

            input.value = "";
          };
        });
      }

      // Cleanup function
      function cleanup() {
        if (debounceTimer) {
          clearTimeout(debounceTimer);
          debounceTimer = null;
        }
      }

      
      input.addEventListener("focus", () => {
        if (!isLoading) {
          runLoader(input.value.trim());
        }
      });

      // Debounced search
      input.addEventListener("input", (e) => {
        if (debounceTimer) clearTimeout(debounceTimer);

        debounceTimer = setTimeout(() => {
          runLoader(e.target.value.trim());
        }, DEBOUNCE_DELAY);
      });

      // Close dropdown on outside click
      const outsideClickHandler = (e) => {
        if (!e.target.closest(".product-search")) {
          results.style.display = "none";
        }
      };
      document.addEventListener("mousedown", outsideClickHandler);

      // Cleanup on page unload
      window.addEventListener('beforeunload', cleanup);
    })();
  </script>
  `;
}

export async function action({ request }) {
  const { customer, admin } = await requireLoggedInCustomer(request);

  if (!customer) {
    return new Response(JSON.stringify({ error: "Not authenticated" }), {
      status: 401,
      headers: { "Content-Type": "application/json" },
    });
  }

  const formData = await request.formData();

  const result = await createPrescription(admin, {
    patientEmail: formData.get("patient_email"),
    medication: formData.get("medication"),
    dosage: formData.get("dosage"),
    instructions: formData.get("instructions") || "",
    doctorId: customer.id,
    doctorName: [customer.firstName, customer.lastName]
      .filter(Boolean)
      .join(" "),
    medicationVariantIds: formData.get("medication_variant_ids"),
  });
  if (result.error) {
    return new Response(JSON.stringify({ error: result.error }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }

  return new Response(null, {
    status: 302,
    headers: { Location: "/apps/prescriptions/dashboard?success=created" },
  });
}

function escapeHtml(str = "") {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}
