package com.ravnsouth.repbook;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.android.billingclient.api.*;
import java.util.*;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;

@CapacitorPlugin(name = "RavnStoreBilling")
public class RavnStoreBillingPlugin extends Plugin {
    // Do not enable until Play catalogue, server verification, acknowledgement and renewal/refund tests pass.
    private static final boolean PURCHASES_ENABLED = false;
    private static final List<String> IDS = Arrays.asList("com.ravnsouth.jack.monthly", "com.ravnsouth.jill.monthly", "com.ravnsouth.both.monthly", "com.ravnsouth.programmes.monthly", "com.ravnsouth.premium.monthly");
    private BillingClient billing;
    private PluginCall pendingPurchase;

    @Override public void load() {
        billing = BillingClient.newBuilder(getContext())
            .setListener((result, purchases) -> {
                PluginCall call = pendingPurchase;
                pendingPurchase = null;
                if (call == null) return;
                if (result.getResponseCode() == BillingClient.BillingResponseCode.USER_CANCELED) {
                    JSObject cancelled = new JSObject(); cancelled.put("status", "cancelled"); call.resolve(cancelled);
                } else if (result.getResponseCode() == BillingClient.BillingResponseCode.OK && purchases != null) {
                    JSObject response = new JSObject(); response.put("status", "serverVerificationRequired");
                    response.put("transactions", evidence(purchases)); call.resolve(response);
                } else call.reject("Play purchase was not completed");
            })
            .enablePendingPurchases(PendingPurchasesParams.newBuilder().enableOneTimeProducts().build())
            .enableAutoServiceReconnection().build();
    }

    private void connected(PluginCall call, Runnable action) {
        if (billing.isReady()) { action.run(); return; }
        billing.startConnection(new BillingClientStateListener() {
            @Override public void onBillingSetupFinished(BillingResult result) {
                if (result.getResponseCode() == BillingClient.BillingResponseCode.OK) action.run();
                else call.reject("Google Play Billing unavailable");
            }
            @Override public void onBillingServiceDisconnected() { }
        });
    }

    private QueryProductDetailsParams query(List<String> ids) {
        List<QueryProductDetailsParams.Product> products = new ArrayList<>();
        for (String id : ids) products.add(QueryProductDetailsParams.Product.newBuilder().setProductId(id).setProductType(BillingClient.ProductType.SUBS).build());
        return QueryProductDetailsParams.newBuilder().setProductList(products).build();
    }

    // The intended Play base plan is a normal monthly auto-renewal, not a trial or installment offer.
    private ProductDetails.SubscriptionOfferDetails ordinaryMonthly(ProductDetails p) {
        if (p.getSubscriptionOfferDetails() == null) return null;
        for (ProductDetails.SubscriptionOfferDetails offer : p.getSubscriptionOfferDetails()) {
            List<ProductDetails.PricingPhase> phases = offer.getPricingPhases().getPricingPhaseList();
            if ("monthly".equals(offer.getBasePlanId()) && offer.getOfferId() == null && phases.size() == 1 && "P1M".equals(phases.get(0).getBillingPeriod()) && phases.get(0).getRecurrenceMode() == ProductDetails.RecurrenceMode.INFINITE_RECURRING) return offer;
        }
        return null;
    }

    @PluginMethod public void catalogue(PluginCall call) {
        connected(call, () -> billing.queryProductDetailsAsync(query(IDS), (result, response) -> {
            if (result.getResponseCode() != BillingClient.BillingResponseCode.OK) { call.reject("Google Play catalogue unavailable"); return; }
            JSArray list = new JSArray();
            for (ProductDetails p : response.getProductDetailsList()) {
                ProductDetails.SubscriptionOfferDetails offer = ordinaryMonthly(p);
                if (offer == null) continue;
                JSObject item = new JSObject(); item.put("id", p.getProductId()); item.put("name", p.getName());
                item.put("localizedPrice", offer.getPricingPhases().getPricingPhaseList().get(0).getFormattedPrice()); list.put(item);
            }
            JSObject data = new JSObject(); data.put("products", list); data.put("purchasesEnabled", PURCHASES_ENABLED); call.resolve(data);
        }));
    }

    // Bind the Play order to the Ravnsouth member without disclosing a raw account ID.
    private String obfuscatedAccount(String account) {
        try {
            byte[] digest = MessageDigest.getInstance("SHA-256").digest(account.toLowerCase(Locale.ROOT).getBytes(StandardCharsets.UTF_8));
            StringBuilder result = new StringBuilder(64);
            for (byte part : digest) result.append(String.format(Locale.ROOT, "%02x", part & 0xff));
            return result.toString();
        } catch (java.security.NoSuchAlgorithmException e) {
            throw new IllegalStateException("Account binding unavailable");
        }
    }
    @PluginMethod public void purchase(PluginCall call) {
        if (!PURCHASES_ENABLED) { call.reject("Server verification is not enabled"); return; }
        String id = call.getString("productId"), account = call.getString("accountId");
        if (!IDS.contains(id) || account == null || !account.matches("[a-fA-F0-9-]{36}")) { call.reject("Invalid product or account"); return; }
        if (pendingPurchase != null) { call.reject("Purchase already pending"); return; }
        connected(call, () -> billing.queryProductDetailsAsync(query(Collections.singletonList(id)), (result, response) -> {
            if (result.getResponseCode() != BillingClient.BillingResponseCode.OK || response.getProductDetailsList().size() != 1) { call.reject("Subscription unavailable"); return; }
            ProductDetails p = response.getProductDetailsList().get(0);
            ProductDetails.SubscriptionOfferDetails offer = ordinaryMonthly(p);
            if (offer == null) { call.reject("Monthly plan unavailable"); return; }
            BillingFlowParams.ProductDetailsParams item = BillingFlowParams.ProductDetailsParams.newBuilder().setProductDetails(p).setOfferToken(offer.getOfferToken()).build();
            BillingFlowParams params = BillingFlowParams.newBuilder().setProductDetailsParamsList(Collections.singletonList(item)).setObfuscatedAccountId(obfuscatedAccount(account)).build();
            getActivity().runOnUiThread(() -> {
                if (pendingPurchase != null) { call.reject("Purchase already pending"); return; }
                pendingPurchase = call;
                BillingResult launch = billing.launchBillingFlow(getActivity(), params);
                if (launch.getResponseCode() != BillingClient.BillingResponseCode.OK) { pendingPurchase = null; call.reject("Google Play could not open checkout"); }
            });
        }));
    }

    private JSArray evidence(List<Purchase> purchases) {
        JSArray transactions = new JSArray();
        for (Purchase purchase : purchases) {
            if (purchase.getPurchaseState() != Purchase.PurchaseState.PURCHASED) continue;
            for (String id : purchase.getProducts()) {
                if (!IDS.contains(id)) continue;
                JSObject item = new JSObject(); item.put("productId", id); item.put("purchaseToken", purchase.getPurchaseToken()); transactions.put(item);
            }
        }
        return transactions; // Never acknowledge or grant locally; server verification is required.
    }

    @PluginMethod public void existingTransactions(PluginCall call) {
        connected(call, () -> billing.queryPurchasesAsync(QueryPurchasesParams.newBuilder().setProductType(BillingClient.ProductType.SUBS).build(), (result, purchases) -> {
            if (result.getResponseCode() != BillingClient.BillingResponseCode.OK) { call.reject("Unable to recover Play subscriptions"); return; }
            JSObject response = new JSObject(); response.put("transactions", evidence(purchases)); call.resolve(response);
        }));
    }
}
