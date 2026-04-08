// app/services/prescription.server.js
// ✅ Business logic layer with security built-in

/**
 * Create a new prescription (doctors only)
 *
 * SECURITY:
 * - Verifies patient exists and has "patient" tag
 * - Creates metafield linking prescription to patient
 * - All data stored in Shopify (no external DB)
 *
 * @param {Object} admin - Admin API context
 * @param {Object} prescriptionData - Prescription details
 * @returns {Promise<{prescription: Object|null, error: string|null}>}
 */
export async function createPrescription(admin, prescriptionData) {
  const { patientEmail, medication, dosage, instructions, doctorName, medicationVariantIds } =
    prescriptionData;

  try {
    // Step 1: Find patient by email
    const patientResponse = await admin.graphql(
      `
        query findPatient($email: String!) {
          customers(first: 1, query: $email) {
            edges {
              node {
                id
                email
                tags
              }
            }
          }
        }
      `,
      {
        variables: { email: patientEmail },
      }
    );


    const patientData = await patientResponse.json();
    const patient = patientData?.data?.customers?.edges[0]?.node;

    if (!patient) {
      return { prescription: null, error: "Patient not found" };
    }

    // ✅ SECURITY: Verify target is actually a patient
    if (!patient.tags.includes("patient")) {
      return {
        prescription: null,
        error: "Customer does not have patient role",
      };
    }

    /* ---------------------------------- */
    /* Step 2: Build line items           */
    /* ---------------------------------- */

    const variantIds = medicationVariantIds
      ?.split(",")
      .map((id) => id.trim())
      .filter(Boolean);

    if (!variantIds || variantIds.length === 0) {
      return {
        prescription: null,
        error: "No medication selected",
      };
    }

    const lineItems = variantIds.map((variantId) => ({
      variantId,
      quantity: 1,
    }));

    /* ---------------------------------- */
    /* Step 3: Create Draft Order         */
    /* ---------------------------------- */

    const draftOrderResponse = await admin.graphql(
      `
        mutation createPrescription($input: DraftOrderInput!) {
          draftOrderCreate(input: $input) {
            draftOrder {
              id
              name
              createdAt
            }
            userErrors {
              field
              message
            }
          }
        }
      `,
      {
        variables: {
          input: {
            email: patient.email,
            note: `Medication: ${medication}\nDosage: ${dosage}\nInstructions: ${instructions}`,
            tags: ["prescription"],
            customAttributes: [
              { key: "medication", value: medication },
              { key: "dosage", value: dosage },
              { key: "prescribed_by", value: doctorName },
              {
                key: "variant_ids",
                value: variantIds.join(","),
              },
            ],
            lineItems: lineItems,
          },
        },
      }
    );

    const draftOrderData = await draftOrderResponse.json();
    const errors = draftOrderData.data?.draftOrderCreate?.userErrors;

    if (errors && errors.length > 0) {
      return { prescription: null, error: errors[0].message };
    }

    const draftOrder = draftOrderData.data?.draftOrderCreate?.draftOrder;

    // Step 3: Add metafield for patient association
    // ✅ CRITICAL SECURITY: This metafield enables patient-scoped access
    const metafieldResponse = await admin.graphql(
      `
        mutation setPrescriptionMetafield($metafields: [MetafieldsSetInput!]!) {
          metafieldsSet(metafields: $metafields) {
            metafields {
              id
            }
            userErrors {
              field
              message
            }
          }
        }
      `,
      {
        variables: {
          metafields: [
            {
              ownerId: draftOrder.id,
              namespace: "prescription",
              key: "prescribed_by",
              type: "single_line_text_field",
              value: doctorName,
            },
            {
              ownerId: draftOrder.id,
              namespace: "prescription",
              key: "patient_id",
              type: "single_line_text_field",
              value: patient.id,
            },
            {
              ownerId: draftOrder.id,
              namespace: "prescription",
              key: "variant_ids",
              type: "single_line_text_field",
              value: variantIds.join(","),
            },
            {
              ownerId: draftOrder.id,
              namespace: "prescription",
              key: "dosage",
              type: "single_line_text_field",
              value: dosage,
            },
          ],
        },
      }
    );

    const metafieldData = await metafieldResponse.json();
    const metafieldErrors = metafieldData.data?.metafieldsSet?.userErrors;

    if (metafieldErrors && metafieldErrors.length > 0) {
      console.error("Metafield creation error:", metafieldErrors);
      // Non-fatal: Draft order was created successfully
    }

    return {
      prescription: {
        doctorName,
        id: draftOrder.name,
        draftOrderId: draftOrder.id,
        patientId: patient.id,
        patientEmail: patient.email,
        medication,
        dosage,
        instructions,
        variantIds,
        status: "PENDING",
        createdAt: draftOrder.createdAt,
      },
      error: null,
    };
  } catch (error) {
    console.error("Error creating prescription:", error);
    return {
      prescription: null,
      error: "Internal server error",
    };
  }
}

/**
 * Fetch all prescriptions (doctors only)
 *
 * SECURITY: Only call this after verifying user has "doctor" role
 *
 * @param {Object} admin - Admin API context
 * @returns {Promise<Array>} Array of all prescriptions
 */
export async function getAllPrescriptions(admin) {
  const response = await admin.graphql(`
    query getAllPrescriptions {
      draftOrders(first: 100, query: "tag:prescription") {
        edges {
          node {
            id
            name
            email
            createdAt
            status
            note2
            customer {
              id
            }
            lineItems(first: 20) {
              edges {
                node {
                  title
                  quantity
                  originalUnitPrice
                  variant {
                    id
                  }
                }
              }
            }
            metafields(first: 10, namespace: "prescription") {
              edges {
                node {
                  key
                  value
                }
              }
            }
          }
        }
      }
    }
  `);

  const data = await response.json();
  const edges = data.data?.draftOrders?.edges || [];

  return edges.map((edge) => parsePrescriptionFromDraftOrder(edge.node));
}

/**
 * Fetch prescriptions for specific patient
 *
 * SECURITY: Filters by patient_id metafield on server side
 * Ensures patients can ONLY access their own prescriptions
 *
 * @param {Object} admin - Admin API context
 * @param {string} customerId - Customer ID to filter by
 * @returns {Promise<Array>} Array of patient's prescriptions
 */
export async function getPatientPrescriptions(admin, customerId) {
  // Fetch all prescriptions with tag filter
  const response = await admin.graphql(`
    query getPatientPrescriptions {
      draftOrders(first: 100, query: "tag:prescription") {
        edges {
          node {
            id
            name
            email
            createdAt
            status
            note2
            customer {
              id
            }
            lineItems(first: 20) {
              edges {
                node {
                  title
                  quantity
                  originalUnitPrice
                  variant {
                    id
                  }
                }
              }
            }
            metafields(first: 10, namespace: "prescription") {
              edges {
                node {
                  key
                  value
                }
              }
            }
          }
        }
      }
    }
  `);

  const data = await response.json();
  const edges = data.data?.draftOrders?.edges || [];

  // ✅ CRITICAL SECURITY: Server-side filtering
  // Parse all prescriptions and filter by patient ID
  return edges
    .map((edge) => parsePrescriptionFromDraftOrder(edge.node))
    .filter((rx) => rx.patientId === customerId);
}

/**
 * Update prescription status (doctors only)
 *
 * @param {Object} admin - Admin API context
 * @param {string} draftOrderId - Draft Order ID
 * @param {string} status - New status
 * @returns {Promise<{success: boolean, error: string|null}>}
 */
export async function updatePrescriptionStatus(admin, draftOrderId, status) {
  try {
    await admin.graphql(
      `
        mutation updatePrescriptionStatus($metafields: [MetafieldsSetInput!]! $id: ID!) {
          metafieldsSet(metafields: $metafields) {
            metafields {
              id
            }
            userErrors {
              field
              message
            }
          }
           draftOrderComplete(id: $id) {
            draftOrder {
              id
              name
              status
            }
          }
        }
      `,
      {
        variables: {
          metafields: [
            {
              ownerId: draftOrderId,
              namespace: "prescription",
              key: "status",
              type: "single_line_text_field",
              value: status,
            },
          ],
          id: draftOrderId,
        },
      }
    );

    return { success: true, error: null };
  } catch (error) {
    console.error("Error updating prescription:", error);
    return { success: false, error: "Failed to update status" };
  }
}

/**
 * Helper: Parse draft order into Prescription object
 *
 * @param {Object} draftOrder - Draft order from GraphQL
 * @returns {Object} Parsed prescription object
 */
function parsePrescriptionFromDraftOrder(draftOrder) {
  const metafields = draftOrder.metafields?.edges?.map((e) => e.node) || [];

  const getMetafield = (key) =>
    metafields.find((mf) => mf.key === key)?.value || "";

  // Extract line items (products)
  const lineItems = draftOrder.lineItems?.edges?.map((e) => e.node) || [];
  const products = lineItems.map((item) => ({
    title: item.title,
    quantity: item.quantity,
    price: item.originalUnitPrice || "0.00",
    variantId: item.variant?.id || null,
  }));

  return {
    doctorName: getMetafield("prescribed_by"),
    id: draftOrder.name,
    draftOrderId: draftOrder.id,
    patientId: draftOrder.customer?.id || getMetafield("patient_id"),
    patientEmail: draftOrder.email,
    medication:
      getMetafield("medication") ||
      extractFromNote(draftOrder.note, "Medication"),
    dosage: getMetafield("dosage") || extractFromNote(draftOrder.note, "Dosage"),
    instructions: extractFromNote(draftOrder.note, "Instructions"),
    status: getMetafield("status") || draftOrder.status || "PENDING",
    createdAt: draftOrder.createdAt,
    products: products,
  };
}

/**
 * Helper: Extract field from note
 *
 * @param {string} note - Note field from draft order
 * @param {string} field - Field name to extract
 * @returns {string} Extracted value
 */
function extractFromNote(note, field) {
  if (!note) return "";
  const regex = new RegExp(`${field}:\\s*(.+?)(?:\\n|$)`, "i");
  const match = note.match(regex);
  return match ? match[1].trim() : "";
}
