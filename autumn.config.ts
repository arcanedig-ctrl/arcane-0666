import { feature, plan, item } from "atmn";

// Boolean entitlement unlocked once the seller pays the one-time registration fee.
export const sellerAccess = feature({
  id: "seller_access",
  name: "Seller Access",
  type: "boolean",
});

// One-time 4.99€ seller registration fee.
export const sellerPlan = plan({
  id: "seller",
  name: "Seller Registration",
  price: { amount: 499, interval: "one_off" },
  items: [
    item({
      featureId: sellerAccess.id,
    }),
  ],
});

export default {
  features: [sellerAccess],
  plans: [sellerPlan],
};
