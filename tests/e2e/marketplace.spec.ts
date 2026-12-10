import { test, expect } from "@playwright/test";

test.describe("Botanic Home Delhi NCR Marketplace E2E", () => {
  test("homepage, catalog filtering, search, and pincode serviceability", async ({
    page,
  }) => {
    await page.goto("/");
    await expect(
      page.getByRole("heading", {
        name: /Bring Nature's Beauty/i,
      })
    ).toBeVisible();

    // Verify pincode check modal works for serviceable & unserviceable pincodes
    await page.getByTitle("Check Delhi NCR Delivery Pincode").click();
    await page.getByPlaceholder("e.g. 110017 or 122002").fill("110017");
    await page.getByRole("button", { name: "Verify" }).click();
    await expect(page.getByText(/Saket \/ Malviya Nagar/i)).toBeVisible();

    await page.getByPlaceholder("e.g. 110017 or 122002").fill("400001");
    await page.getByRole("button", { name: "Verify" }).click();
    await expect(page.getByText(/unavailable for pincode 400001/i)).toBeVisible();
    await page.getByRole("button", { name: "Close" }).click();

    // Browse catalog & product detail
    await page.goto("/plants");
    await expect(page.getByText("Monstera Deliciosa").first()).toBeVisible();
    await page.goto("/product/monstera-deliciosa-indoor-plant");
    await expect(
      page.getByRole("heading", { name: "Monstera Deliciosa" })
    ).toBeVisible();
  });

  test("customer login, add to cart, checkout with server-verified mock Razorpay, and order history", async ({
    page,
  }) => {
    await page.goto("/login");
    await page.getByLabel("Email Address").fill("ananya.demo@example.com");
    await page.getByLabel("Password").fill("Demo@1234");
    await page.getByRole("button", { name: "Sign In" }).click();
    await page.waitForURL("**/account");

    await page.goto("/product/monstera-deliciosa-indoor-plant");
    await page.getByRole("button", { name: "Add to cart" }).first().click();
    await expect(page.getByText(/Added to your Botanic Home cart/i)).toBeVisible();

    await page.goto("/checkout");
    await expect(page.getByText(/Botanic Home Flagship Nursery/i)).toBeVisible();
    await page.getByRole("button", { name: /Proceed to Pay/i }).click();

    // Sandbox verification modal
    await expect(page.getByText(/Razorpay Sandbox/i)).toBeVisible();
    await page.getByRole("button", { name: /Verify & Capture Payment/i }).click();
    await page.waitForURL("**/account/orders/**");
    await expect(page.getByText(/CONFIRMED/i).first()).toBeVisible();
  });

  test("partner portal isolation and admin console access", async ({ page }) => {
    // Sign in as Partner
    await page.goto("/login");
    await page.getByLabel("Email Address").fill("greenleaf.nursery@demo.in");
    await page.getByLabel("Password").fill("Demo@1234");
    await page.getByRole("button", { name: "Sign In" }).click();
    await page.waitForURL("**/partner/dashboard");
    await expect(
      page.getByRole("heading", { name: /Partner Nursery Overview/i })
    ).toBeVisible();

    // Partner cannot access /admin -> redirected to /
    await page.goto("/admin");
    await expect(page).not.toHaveURL(/\/admin/);

    // Sign out & sign in as Super Admin
    await page.goto("/partner/dashboard");
    await page.getByRole("button", { name: "Sign Out" }).click();
    await page.waitForURL("**/login");
    await page.getByLabel("Email Address").fill("admin@vanaurancr.in");
    await page.getByLabel("Password").fill("Admin@Demo123!");
    await page.getByRole("button", { name: "Sign In" }).click();
    await page.waitForURL("**/admin");
    await expect(
      page.getByRole("heading", { name: /Delhi NCR Marketplace Overview/i })
    ).toBeVisible();
  });
});
