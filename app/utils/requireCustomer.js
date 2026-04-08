import { authenticate } from "../shopify.server";

export async function requireLoggedInCustomer(request) {
  const { admin, liquid } = await authenticate.public.appProxy(request);
  const url = new URL(request.url);
  const loggedInCustomerId = url.searchParams.get("logged_in_customer_id");

  if (!loggedInCustomerId) {
    return {
      customer: null,
      admin,
      liquid,
    };
  }

  const response = await admin.graphql(
    `#graphql
      query ($id: ID!) {
        customer(id: $id) {
          id
          firstName
          tags
        }
      }
    `,
    {
      variables: {
        id: `gid://shopify/Customer/${loggedInCustomerId}`,
      },
    }
  );

  const json = await response.json();
  const customer = json?.data?.customer ?? null;
  return {
    customer,
    admin,
    liquid,
  };
}
