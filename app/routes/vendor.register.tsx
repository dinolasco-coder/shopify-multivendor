import type { ActionFunctionArgs, LoaderFunctionArgs } from "react-router";
import {
  Form,
  Link,
  redirect,
  useActionData,
  useLoaderData,
  useNavigation,
} from "react-router";
import { useState } from "react";
import {
  Banner,
  BlockStack,
  Button,
  Text,
  TextField,
} from "@shopify/polaris";
import {
  createVendor,
  getVendorByEmail,
} from "../models/vendor.server";
import { getOrCreateSettings } from "../models/settings.server";
import { hashPassword } from "../services/password.server";
import {
  getVendorSessionToken,
  startVendorSession,
} from "../services/vendor-auth.server";
import { getVendorFromSessionToken } from "../models/vendor-session.server";
import { VendorAuthShell, ShopifyMark } from "../components/VendorAuthShell";
import {
  REGISTER_LOCK_MS,
  REGISTER_MAX_ATTEMPTS,
  REGISTER_WINDOW_MS,
  assertSameOrigin,
  checkRateLimit,
  clearAttempts,
  recordFailedAttempt,
  registerAttemptKey,
} from "../services/login-rate-limit.server";
import { resolveVendorPortalShop } from "../services/portal-shop.server";
import { isGoogleOAuthConfigured } from "../services/google-oauth.server";

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const token = getVendorSessionToken(request);
  const vendor = await getVendorFromSessionToken(token);
  if (vendor) {
    throw redirect(vendor.status === "approved" ? "/vendor" : "/vendor/pending");
  }

  const portalShop = await resolveVendorPortalShop();
  const googleEnabled = isGoogleOAuthConfigured();

  if (!portalShop) {
    return {
      portalShop: null as string | null,
      registrationOpen: false,
      googleEnabled: false,
      error:
        "Vendor portal shop is not configured. Set VENDOR_PORTAL_SHOP on the server (e.g. your-store.myshopify.com).",
    };
  }

  const settings = await getOrCreateSettings(portalShop);
  if (!settings.allowPublicRegistration) {
    return {
      portalShop,
      registrationOpen: false,
      googleEnabled,
      error:
        "Public seller registration is turned off. Ask the store admin for an invite.",
    };
  }

  return {
    portalShop,
    registrationOpen: true,
    googleEnabled,
    error: null as string | null,
  };
};

export const action = async ({ request }: ActionFunctionArgs) => {
  const originError = assertSameOrigin(request);
  if (originError) return { error: originError };

  const portalShop = await resolveVendorPortalShop();
  if (!portalShop) {
    return {
      error:
        "Vendor portal shop is not configured. Set VENDOR_PORTAL_SHOP on the server.",
    };
  }

  const key = registerAttemptKey(request);
  const limit = checkRateLimit(key, REGISTER_MAX_ATTEMPTS, REGISTER_WINDOW_MS);
  if (!limit.allowed) {
    return { error: limit.message, locked: true };
  }

  const form = await request.formData();
  const name = String(form.get("name") || "").trim();
  const email = String(form.get("email") || "").trim().toLowerCase();
  const password = String(form.get("password") || "");
  const passwordConfirm = String(form.get("passwordConfirm") || "");
  const contactName = String(form.get("contactName") || "").trim();
  const address = String(form.get("address") || "").trim();

  if (!name || !email || password.length < 8) {
    recordFailedAttempt(
      key,
      REGISTER_MAX_ATTEMPTS,
      REGISTER_WINDOW_MS,
      REGISTER_LOCK_MS,
    );
    return {
      error: "Business name, email, and password (8+ chars) are required.",
    };
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    recordFailedAttempt(
      key,
      REGISTER_MAX_ATTEMPTS,
      REGISTER_WINDOW_MS,
      REGISTER_LOCK_MS,
    );
    return { error: "Enter a valid email address." };
  }

  if (password !== passwordConfirm) {
    recordFailedAttempt(
      key,
      REGISTER_MAX_ATTEMPTS,
      REGISTER_WINDOW_MS,
      REGISTER_LOCK_MS,
    );
    return { error: "Password and confirmation do not match." };
  }

  const existing = await getVendorByEmail(portalShop, email);
  if (existing) {
    recordFailedAttempt(
      key,
      REGISTER_MAX_ATTEMPTS,
      REGISTER_WINDOW_MS,
      REGISTER_LOCK_MS,
    );
    return { error: "An account with that email already exists." };
  }

  const settings = await getOrCreateSettings(portalShop);
  if (!settings.allowPublicRegistration) {
    return {
      error:
        "Public seller registration is turned off. Ask the store admin for an invite.",
    };
  }

  const vendor = await createVendor({
    shop: portalShop,
    name,
    email,
    passwordHash: hashPassword(password),
    contactName: contactName || null,
    address: address || null,
    commissionPercent: settings.defaultCommissionPercent,
    commissionFlat: settings.defaultCommissionFlat ?? 0,
    status: "pending",
  });

  clearAttempts(key);

  const { cookie } = await startVendorSession(vendor.id);
  return redirect("/vendor/pending", {
    headers: { "Set-Cookie": cookie },
  });
};

export default function VendorRegister() {
  const {
    portalShop,
    registrationOpen,
    googleEnabled,
    error: loaderError,
  } = useLoaderData<typeof loader>();
  const actionData = useActionData<typeof action>();
  const navigation = useNavigation();
  const busy = navigation.state !== "idle";
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [passwordConfirm, setPasswordConfirm] = useState("");
  const [contactName, setContactName] = useState("");
  const [address, setAddress] = useState("");
  const blocked = !registrationOpen || Boolean(loaderError);

  return (
    <VendorAuthShell>
      <div className="vendor-auth-card">
        <BlockStack gap="500">
          <div className="vendor-auth-brand">
            <ShopifyMark />
            <Text as="h1" variant="headingXl" alignment="center">
              Create account
            </Text>
            <Text as="p" tone="subdued" alignment="center">
              Start selling on this store. An admin will approve you first.
            </Text>
          </div>

          {(loaderError || actionData?.error) && (
            <Banner tone="critical">{loaderError || actionData?.error}</Banner>
          )}

          {portalShop && (
            <Text as="p" tone="subdued" alignment="center">
              Store: {portalShop}
            </Text>
          )}

          {googleEnabled && !blocked ? (
            <Button
              url="/vendor/auth/google?intent=register"
              size="large"
              fullWidth
              disabled={busy}
            >
              Continue with Google
            </Button>
          ) : null}

          <Form method="post">
            <input type="hidden" name="name" value={name} />
            <input type="hidden" name="email" value={email} />
            <input type="hidden" name="password" value={password} />
            <input type="hidden" name="passwordConfirm" value={passwordConfirm} />
            <input type="hidden" name="contactName" value={contactName} />
            <input type="hidden" name="address" value={address} />
            <BlockStack gap="400">
              <TextField
                label="Business name"
                value={name}
                onChange={setName}
                autoComplete="organization"
                placeholder="Your business name"
                disabled={blocked}
              />
              <TextField
                label="Email"
                type="email"
                value={email}
                onChange={setEmail}
                autoComplete="email"
                placeholder="Email"
                disabled={blocked}
              />
              <TextField
                label="Contact name"
                value={contactName}
                onChange={setContactName}
                autoComplete="name"
                placeholder="Owner or primary contact (optional)"
                disabled={blocked}
              />
              <TextField
                label="Business address"
                value={address}
                onChange={setAddress}
                multiline={3}
                autoComplete="street-address"
                placeholder="Street, barangay, city, province (optional)"
                disabled={blocked}
              />
              <TextField
                label="Password"
                type="password"
                value={password}
                onChange={setPassword}
                autoComplete="new-password"
                placeholder="Password"
                helpText="At least 8 characters"
                disabled={blocked}
              />
              <TextField
                label="Confirm password"
                type="password"
                value={passwordConfirm}
                onChange={setPasswordConfirm}
                autoComplete="new-password"
                placeholder="Confirm password"
                disabled={blocked}
              />
              <Button
                submit
                variant="primary"
                size="large"
                fullWidth
                loading={busy}
                disabled={
                  blocked ||
                  Boolean(actionData && "locked" in actionData && actionData.locked)
                }
              >
                Create account
              </Button>
            </BlockStack>
          </Form>

          <div className="vendor-auth-footer">
            <Text as="p" alignment="center">
              Already have an account?{" "}
              <Link to="/vendor/login" className="vendor-auth-link">
                Log in
              </Link>
            </Text>
          </div>
        </BlockStack>
      </div>
    </VendorAuthShell>
  );
}
