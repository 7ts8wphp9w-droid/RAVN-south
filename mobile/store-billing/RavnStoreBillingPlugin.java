package com.ravnsouth.repbook;

import android.content.Intent;
import android.net.Uri;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.android.billingclient.api.*;
import java.util.*;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.net.HttpURLConnection;
import java.net.URL;
import java.io.InputStream;
import java.io.OutputStream;
import java.io.ByteArrayOutputStream;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;

@CapacitorPlugin(name = "RavnStoreBilling")
public class RavnStoreBillingPlugin extends Plugin {
    private static final String ENDPOINT="https://boalacuzelujpifbbptm.supabase.co/functions/v1/google-member-billing";
    private static final List<String> IDS = Arrays.asList("com.ravnsouth.jack.monthly", "com.ravnsouth.jill.monthly", "com.ravnsouth.both.monthly", "com.ravnsouth.programmes.monthly", "com.ravnsouth.premium.monthly");
    private BillingClient billing;
    private final ExecutorService io=Executors.newSingleThreadExecutor();
    private Pending pendingPurchase;
    private static class Pending {
        final PluginCall call;
        final String access, environment, product;
        Pending(PluginCall call,String access,String environment,String product){this.call=call;this.access=access;this.environment=environment;this.product=product;}
    }
    @Override public void load() {
        billing = BillingClient.newBuilder(getContext())
            .setListener((result, purchases) -> {
                Pending pending=pendingPurchase;pendingPurchase=null;
                if (pending==null) return;
                if (result.getResponseCode()==BillingClient.BillingResponseCode.USER_CANCELED) {
                    JSObject response=new JSObject();response.put("status","cancelled");pending.call.resolve(response);return;
                }
                if(result.getResponseCode()!=BillingClient.BillingResponseCode.OK||purchases==null){pending.call.reject("Play purchase not confirmed");return;}
                Purchase purchased=null;
                for(Purchase p:purchases)if(p.getProducts().contains(pending.product)){
                    if(p.getPurchaseState()==Purchase.PurchaseState.PENDING){JSObject response=new JSObject();response.put("status","pending");pending.call.resolve(response);return;}
                    if(p.getPurchaseState()==Purchase.PurchaseState.PURCHASED)purchased=p;
                }
                if(purchased==null){pending.call.reject("Play purchase not confirmed");return;}
                final Purchase evidence=purchased;
                io.execute(()->{
                    try{
                        JSObject verified=verify(evidence,pending.access,pending.environment);
                        if(!verified.optBoolean("verified",false))throw new Exception();
                        JSObject response=new JSObject();response.put("status",verified.optBoolean("active",false)?"verified":"pending");response.put("environment",pending.environment);pending.call.resolve(response);
                    }catch(Exception e){pending.call.reject("Purchase not confirmed. Restore purchases before retrying.");}
                });
            })
            .enablePendingPurchases(PendingPurchasesParams.newBuilder().enableOneTimeProducts().build())
            .enableAutoServiceReconnection().build();
    }

    private JSObject request(String access,JSObject body)throws Exception{
        HttpURLConnection c=(HttpURLConnection)new URL(ENDPOINT).openConnection();
        try{
            c.setInstanceFollowRedirects(false);c.setConnectTimeout(10000);c.setReadTimeout(40000);
            c.setRequestProperty("Accept","application/json");
            if(access!=null)c.setRequestProperty("Authorization","Bearer "+access);
            if(body!=null){
                c.setRequestMethod("POST");c.setDoOutput(true);c.setRequestProperty("Content-Type","application/json");
                byte[] data=body.toString().getBytes(StandardCharsets.UTF_8);
                try(OutputStream o=c.getOutputStream()){o.write(data);}
            }
            if(c.getResponseCode()!=200)throw new Exception("Verification unavailable");
            try(InputStream in=c.getInputStream();ByteArrayOutputStream out=new ByteArrayOutputStream()){
                byte[] buffer=new byte[4096];int n;
                while((n=in.read(buffer))!=-1){out.write(buffer,0,n);if(out.size()>100000)throw new Exception();}
                return new JSObject(new String(out.toByteArray(),StandardCharsets.UTF_8));
            }
        }finally{c.disconnect();}
    }
    private JSObject command(String action,String environment){
        JSObject body=new JSObject();body.put("action",action);body.put("environment",environment);return body;
    }
    private boolean validAuth(String account,String access,String environment){
        return account!=null&&account.matches("[a-fA-F0-9]{8}-[a-fA-F0-9]{4}-[a-fA-F0-9]{4}-[a-fA-F0-9]{4}-[a-fA-F0-9]{12}")&&access!=null&&access.length()>40&&access.length()<16384&&("production".equals(environment)||"sandbox".equals(environment));
    }
    private String environment(JSObject health){
        if(!"ravnsouth-google-play-subscriptions".equals(health.getString("service")))return "";
        if(health.optBoolean("productionEnabled",false))return "production";
        if(health.optBoolean("sandboxEnabled",false))return "sandbox";
        return "";
    }
    private String obfuscatedAccount(String account)throws Exception{
        byte[] digest=MessageDigest.getInstance("SHA-256").digest(account.toLowerCase(Locale.ROOT).getBytes(StandardCharsets.UTF_8));
        StringBuilder result=new StringBuilder(64);for(byte b:digest)result.append(String.format(Locale.ROOT,"%02x",b&0xff));return result.toString();
    }
    private void connected(PluginCall call,Runnable action){
        getActivity().runOnUiThread(()->{
            if(billing.isReady()){action.run();return;}
            billing.startConnection(new BillingClientStateListener(){
                @Override public void onBillingSetupFinished(BillingResult result){if(result.getResponseCode()==BillingClient.BillingResponseCode.OK)action.run();else call.reject("Google Play Billing unavailable");}
                @Override public void onBillingServiceDisconnected(){}
            });
        });
    }
    private QueryProductDetailsParams query(List<String> ids){
        List<QueryProductDetailsParams.Product> products=new ArrayList<>();
        for(String id:ids)products.add(QueryProductDetailsParams.Product.newBuilder().setProductId(id).setProductType(BillingClient.ProductType.SUBS).build());
        return QueryProductDetailsParams.newBuilder().setProductList(products).build();
    }
    private ProductDetails.SubscriptionOfferDetails ordinaryMonthly(ProductDetails p){
        if(p.getSubscriptionOfferDetails()==null)return null;
        for(ProductDetails.SubscriptionOfferDetails offer:p.getSubscriptionOfferDetails()){
            List<ProductDetails.PricingPhase> phases=offer.getPricingPhases().getPricingPhaseList();
            if("monthly".equals(offer.getBasePlanId())&&offer.getOfferId()==null&&phases.size()==1&&"P1M".equals(phases.get(0).getBillingPeriod())&&phases.get(0).getRecurrenceMode()==ProductDetails.RecurrenceMode.INFINITE_RECURRING)return offer;
        }
        return null;
    }
    @PluginMethod public void catalogue(PluginCall call){
        connected(call,()->billing.queryProductDetailsAsync(query(IDS),(result,response)->{
            if(result.getResponseCode()!=BillingClient.BillingResponseCode.OK){call.reject("Google Play catalogue unavailable");return;}
            JSArray list=new JSArray();
            for(ProductDetails p:response.getProductDetailsList()){
                ProductDetails.SubscriptionOfferDetails offer=ordinaryMonthly(p);if(offer==null)continue;
                JSObject item=new JSObject();item.put("id",p.getProductId());item.put("name",p.getName());item.put("localizedPrice",offer.getPricingPhases().getPricingPhaseList().get(0).getFormattedPrice());list.put(item);
            }
            io.execute(()->{
                String e="";try{e=environment(request(null,null));}catch(Exception ignored){}
                JSObject data=new JSObject();data.put("products",list);data.put("purchasesEnabled",!e.isEmpty()&&list.length()==IDS.size());data.put("environment",e);call.resolve(data);
            });
        }));
    }
    @PluginMethod public void status(PluginCall call){
        String member=call.getString("accountId"),access=call.getString("accessToken"),e=call.getString("environment");
        if(!validAuth(member,access,e)){call.reject("Sign in");return;}
        io.execute(()->{try{call.resolve(request(access,command("status",e)));}catch(Exception x){call.reject("Google Play verification unavailable");}});
    }
    @PluginMethod public void purchase(PluginCall call){
        String id=call.getString("productId"),member=call.getString("accountId"),access=call.getString("accessToken"),e=call.getString("environment");
        if(!IDS.contains(id)||!validAuth(member,access,e)){call.reject("Invalid plan or account");return;}
        io.execute(()->{
            try{
                if(!e.equals(environment(request(null,null))))throw new Exception();
                JSObject body=command("preflight",e);body.put("productId",id);
                JSObject preflight=request(access,body);
                if(!preflight.optBoolean("ready",false)||!member.equalsIgnoreCase(preflight.getString("member"))||!obfuscatedAccount(member).equals(preflight.getString("obfuscatedAccountId")))throw new Exception();
                connected(call,()->billing.queryProductDetailsAsync(query(Collections.singletonList(id)),(result,response)->{
                    if(result.getResponseCode()!=BillingClient.BillingResponseCode.OK||response.getProductDetailsList().size()!=1){call.reject("Subscription unavailable");return;}
                    ProductDetails p=response.getProductDetailsList().get(0);ProductDetails.SubscriptionOfferDetails offer=ordinaryMonthly(p);
                    if(offer==null||!id.equals(p.getProductId())){call.reject("Monthly plan unavailable");return;}
                    BillingFlowParams.ProductDetailsParams item=BillingFlowParams.ProductDetailsParams.newBuilder().setProductDetails(p).setOfferToken(offer.getOfferToken()).build();
                    BillingFlowParams params=BillingFlowParams.newBuilder().setProductDetailsParamsList(Collections.singletonList(item)).setObfuscatedAccountId(preflight.getString("obfuscatedAccountId")).build();
                    getActivity().runOnUiThread(()->{
                        if(pendingPurchase!=null){call.reject("Purchase already pending");return;}
                        pendingPurchase=new Pending(call,access,e,id);
                        BillingResult launched=billing.launchBillingFlow(getActivity(),params);
                        if(launched.getResponseCode()!=BillingClient.BillingResponseCode.OK){pendingPurchase=null;call.reject("Google Play could not open checkout");}
                    });
                }));
            }catch(Exception ex){call.reject("Purchase verification is not ready or another membership exists");}
        });
    }
    private JSObject verify(Purchase p,String access,String e)throws Exception{
        if(p.getPurchaseState()!=Purchase.PurchaseState.PURCHASED||p.getProducts().size()!=1||!IDS.contains(p.getProducts().get(0)))throw new Exception();
        JSObject body=command("verify",e);body.put("purchaseToken",p.getPurchaseToken());return request(access,body);
    }
    @PluginMethod public void restore(PluginCall call){
        String member=call.getString("accountId"),access=call.getString("accessToken"),e=call.getString("environment");
        if(!validAuth(member,access,e)){call.reject("Sign in");return;}
        connected(call,()->billing.queryPurchasesAsync(QueryPurchasesParams.newBuilder().setProductType(BillingClient.ProductType.SUBS).build(),(result,purchases)->{
            if(result.getResponseCode()!=BillingClient.BillingResponseCode.OK){call.reject("Unable to recover subscriptions");return;}
            io.execute(()->{
                int count=0;
                for(Purchase p:purchases){
                    if(p.getPurchaseState()!=Purchase.PurchaseState.PURCHASED)continue;
                    try{JSObject v=verify(p,access,e);if(v.optBoolean("verified",false)&&v.optBoolean("active",false))count++;}catch(Exception ignored){}
                }
                JSObject data=new JSObject();data.put("verifiedCount",count);call.resolve(data);
            });
        }));
    }
    @PluginMethod public void manage(PluginCall call){
        getActivity().runOnUiThread(()->{try{getActivity().startActivity(new Intent(Intent.ACTION_VIEW,Uri.parse("https://play.google.com/store/account/subscriptions?package=com.ravnsouth.repbook")));call.resolve();}catch(Exception e){call.reject("Unable to open Google Play subscriptions");}});
    }
}
