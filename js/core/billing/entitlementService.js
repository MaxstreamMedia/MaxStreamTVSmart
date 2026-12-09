import { fetchSupabaseAuth } from "../auth/supabaseAuthFetch.js";
import { AuthManager } from "../auth/authManager.js";

const DEFAULT_ENTITLEMENT = {
  plan_code: "free",
  status: "inactive",
  max_profiles: 1,
  allow_custom_addons: false,
  allow_custom_plugins: false,
  current_period_end: null,
  is_active: false
};

let cachedEntitlement = { ...DEFAULT_ENTITLEMENT };

export const EntitlementService = {
  getCurrent() {
    return cachedEntitlement;
  },

  clear() {
    cachedEntitlement = { ...DEFAULT_ENTITLEMENT };
  },

  async refresh() {
    if (!AuthManager.isAuthenticated) {
      this.clear();
      return cachedEntitlement;
    }
    try {
      const res = await fetchSupabaseAuth("/rest/v1/rpc/get_my_entitlement", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: "{}"
      });
      if (!res || !res.ok) return cachedEntitlement;
      const rows = await res.json();
      if (Array.isArray(rows) && rows.length > 0) {
        cachedEntitlement = { ...DEFAULT_ENTITLEMENT, ...rows[0] };
      }
    } catch (_err) {
      // keep cached entitlement on transient network failures
    }
    return cachedEntitlement;
  },

  isAdmin(entitlement = cachedEntitlement) {
    return Boolean(entitlement?.is_active && String(entitlement?.plan_code || "").toLowerCase() === "admin");
  },

  displayPlanName(entitlement = cachedEntitlement) {
    switch (String(entitlement?.plan_code || "free").toLowerCase()) {
      case "base_29":
        return "Base Plan (₹29/mo)";
      case "plus_39":
        return "Plus Plan (₹39/mo)";
      case "family_59":
        return "Family Plan (₹59/mo)";
      case "admin":
        return "Admin";
      default:
        return entitlement?.is_active ? entitlement.plan_code : "Free";
    }
  }
};
