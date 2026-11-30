import type { LoaderFunctionArgs } from "react-router";
import { Link, useLoaderData } from "react-router";
import { Banner, BlockStack, Button, Card, List, Page, Text } from "@shopify/polaris";
import { authenticateVendor } from "../services/vendor-auth.server";

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const result = await authenticateVendor(request);
  if (result instanceof Response) throw result;
  return { vendor: result.vendor };
};

export default function VendorPending() {
  const { vendor } = useLoaderData<typeof loader>();

  const tone =
    vendor.status === "approved"
      ? "success"
      : vendor.status === "pending"
        ? "info"
        : "critical";

  return (
    <Page
      title="Account status"
      secondaryActions={[
        { content: "Log out", url: "/vendor/logout" },
      ]}
    >
      <Card>
        <BlockStack gap="400">
          <Banner tone={tone}>
            <p>
              Thanks, <strong>{vendor.name}</strong>. Your account is{" "}
              <strong>{vendor.status}</strong>.
            </p>
          </Banner>
          <Text as="p" tone="subdued">
            Shop: {vendor.shop}
          </Text>
          {vendor.status === "pending" && (
            <BlockStack gap="200">
              <Text as="p" fontWeight="semibold">
                What happens next
              </Text>
              <List type="number">
                <List.Item>
                  InabelMarket admin reviews your seller application.
                </List.Item>
                <List.Item>
                  You receive access to add products once you are approved.
                </List.Item>
                <List.Item>
                  After approval, open <strong>Payouts</strong> and add GCash or
                  bank details (exact legal name for GCash).
                </List.Item>
              </List>
              <Text as="p" tone="subdued">
                Check back later or wait for a message from the store admin. You
                can log out and sign in again anytime.
              </Text>
            </BlockStack>
          )}
          {vendor.status === "rejected" && (
            <Text as="p">
              Your application was not approved. Contact the store admin if you
              believe this is a mistake.
            </Text>
          )}
          {vendor.status === "suspended" && (
            <Text as="p">
              Your vendor account is suspended. Contact the store admin for next
              steps.
            </Text>
          )}
          {vendor.status === "approved" && (
            <BlockStack gap="300">
              <Text as="p">You are approved — you can use the seller portal.</Text>
              <Button url="/vendor" variant="primary">
                Go to dashboard
              </Button>
            </BlockStack>
          )}
          <div>
            <Link to="/vendor/logout" className="vendor-auth-link">
              Log out
            </Link>
          </div>
        </BlockStack>
      </Card>
    </Page>
  );
}