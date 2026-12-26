import StoreKit
import Capacitor
import Foundation
import UIKit

// Leave the server's sandbox and production readiness flags disabled until
// provider credentials, notification delivery and membership activation pass testing.
@objc(RavnStoreBillingPlugin)
public class RavnStoreBillingPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "RavnStoreBillingPlugin"
    public let jsName = "RavnStoreBilling"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "catalogue", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "status", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "purchase", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "restore", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "syncExisting", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "manage", returnType: CAPPluginReturnPromise)
    ]
    private let ids = Set(["com.ravnsouth.jack.monthly", "com.ravnsouth.jill.monthly", "com.ravnsouth.both.monthly", "com.ravnsouth.programmes.monthly", "com.ravnsouth.premium.monthly"])
    private let endpoint = URL(string: "https://boalacuzelujpifbbptm.supabase.co/functions/v1/apple-member-billing")!
    private var inFlight = false
    private struct BillingError: Error {}

    @available(iOS 16.0, *)
    private func environment(_ value: AppStore.Environment) throws -> String {
        if value == .production { return "production" }
        if value == .sandbox { return "sandbox" }
        throw BillingError() // Xcode and local StoreKit transactions cannot purchase production access.
    }
    @available(iOS 16.0, *)
    private func appEnvironment() async throws -> String {
        guard case .verified(let app) = try await AppTransaction.shared else { throw BillingError() }
        return try environment(app.environment)
    }
    private func request(_ body: [String: Any]? = nil, token: String? = nil) async throws -> [String: Any] {
        var request = URLRequest(url: endpoint)
        request.timeoutInterval = 35
        request.cachePolicy = .reloadIgnoringLocalCacheData
        if let body {
            guard let token, !token.isEmpty else { throw BillingError() }
            request.httpMethod = "POST"
            request.setValue("Bearer " + token, forHTTPHeaderField: "Authorization")
            request.setValue("application/json", forHTTPHeaderField: "Content-Type")
            request.httpBody = try JSONSerialization.data(withJSONObject: body)
        }
        let (data, response) = try await URLSession.shared.data(for: request)
        guard let status = (response as? HTTPURLResponse)?.statusCode, (200...299).contains(status),
              let object = try JSONSerialization.jsonObject(with: data) as? [String: Any] else { throw BillingError() }
        return object
    }

    @objc func catalogue(_ call: CAPPluginCall) {
        Task { @MainActor in
            do {
                let products = try await Product.products(for: ids)
                let data: [[String: Any]] = products.filter { $0.type == .autoRenewable }.map {
                    ["id": $0.id, "name": $0.displayName, "localizedPrice": $0.displayPrice]
                }
                var ready = false
                var env = "unavailable"
                if #available(iOS 16.0, *), let actual = try? await appEnvironment(), let health = try? await request() {
                    env = actual
                    ready = health[actual == "production" ? "productionEnabled" : "sandboxEnabled"] as? Bool == true
                }
                call.resolve(["products": data, "purchasesEnabled": ready, "environment": env])
            } catch { call.reject("Store catalogue unavailable") }
        }
    }

    @objc func status(_ call: CAPPluginCall) {
        guard #available(iOS 16.0, *), let token = call.getString("accessToken") else { call.reject("Store membership unavailable"); return }
        Task { @MainActor in
            do {
                let actual = try await appEnvironment()
                let status = try await request(["action": "status", "environment": actual], token: token)
                call.resolve(status.merging(["environment": actual]) { current, _ in current })
            } catch { call.reject("Unable to check store membership") }
        }
    }

    @available(iOS 16.0, *)
    private func confirm(_ result: VerificationResult<StoreKit.Transaction>, account: UUID, token: String) async throws -> [String: Any] {
        guard case .verified(let transaction) = result, ids.contains(transaction.productID), transaction.appAccountToken == account else { throw BillingError() }
        let actual = try environment(transaction.environment)
        let response = try await request(["action": "verify", "environment": actual, "transactionJWS": result.jwsRepresentation], token: token)
        guard response["verified"] as? Bool == true,
              response["claimedTransactionId"] as? String == String(transaction.id),
              response["environment"] as? String == actual else { throw BillingError() }
        // Never finish a paid transaction before our verified membership has been recorded.
        guard response["active"] as? Bool == true else { throw BillingError() }
        await transaction.finish()
        return response
    }

    @objc func purchase(_ call: CAPPluginCall) {
        guard #available(iOS 16.0, *), let id = call.getString("productId"), ids.contains(id),
              let account = call.getString("accountId"), let uuid = UUID(uuidString: account),
              let token = call.getString("accessToken") else { call.reject("Invalid product or signed-in account"); return }
        Task { @MainActor in
            guard !inFlight else { call.reject("Store operation already in progress"); return }
            inFlight = true
            defer { inFlight = false }
            do {
                let actual = try await appEnvironment()
                let preflight = try await request(["action": "preflight", "productId": id, "environment": actual], token: token)
                guard preflight["ready"] as? Bool == true, let member = preflight["member"] as? String, UUID(uuidString: member) == uuid else {
                    call.reject("Subscription unavailable or an existing membership requires management"); return
                }
                // A prior StoreKit transaction must be reconciled, not charged again.
                for await result in StoreKit.Transaction.unfinished {
                    if case .verified(let transaction) = result, ids.contains(transaction.productID) {
                        call.reject("Existing Apple transaction requires Restore Purchases"); return
                    }
                }
                for await result in StoreKit.Transaction.currentEntitlements {
                    if case .verified(let transaction) = result, ids.contains(transaction.productID) {
                        call.reject("Existing Apple subscription requires Restore Purchases or Manage Subscription"); return
                    }
                }
                guard let product = try await Product.products(for: [id]).first, product.type == .autoRenewable else { call.reject("Subscription unavailable"); return }
                switch try await product.purchase(options: [.appAccountToken(uuid)]) {
                case .success(let result):
                    let verified = try await confirm(result, account: uuid, token: token)
                    call.resolve(verified.merging(["status": "verified"]) { current, _ in current })
                case .pending: call.resolve(["status": "pending"])
                case .userCancelled: call.resolve(["status": "cancelled"])
                @unknown default: call.reject("Unrecognized purchase result")
                }
            } catch { call.reject("Purchase is not yet confirmed. Do not purchase again; use Restore Purchases.") }
        }
    }

    @objc func manage(_ call: CAPPluginCall) {
        Task { @MainActor in
            do {
                guard let scene = UIApplication.shared.connectedScenes.compactMap({ $0 as? UIWindowScene }).first(where: { $0.activationState == .foregroundActive }) else { throw BillingError() }
                try await AppStore.showManageSubscriptions(in: scene)
                call.resolve()
            } catch { call.reject("Unable to open Apple subscription management") }
        }
    }
    @objc func restore(_ call: CAPPluginCall) { recover(call, explicit: true) }
    @objc func syncExisting(_ call: CAPPluginCall) { recover(call, explicit: false) }
    private func recover(_ call: CAPPluginCall, explicit: Bool) {
        guard #available(iOS 16.0, *), let account = call.getString("accountId"), let uuid = UUID(uuidString: account),
              let token = call.getString("accessToken") else { call.reject("Invalid signed-in account"); return }
        Task { @MainActor in
            guard !inFlight else { call.reject("Store operation already in progress"); return }
            inFlight = true
            defer { inFlight = false }
            do {
                if explicit { try await AppStore.sync() }
                var handled = Set<UInt64>()
                var verified = 0
                // Unfinished transactions are retried after app restart or network failure.
                for await result in StoreKit.Transaction.unfinished {
                    guard case .verified(let transaction) = result, ids.contains(transaction.productID), transaction.appAccountToken == uuid, handled.insert(transaction.id).inserted else { continue }
                    _ = try await confirm(result, account: uuid, token: token); verified += 1
                }
                for await result in StoreKit.Transaction.currentEntitlements {
                    guard case .verified(let transaction) = result, ids.contains(transaction.productID), transaction.appAccountToken == uuid, handled.insert(transaction.id).inserted else { continue }
                    _ = try await confirm(result, account: uuid, token: token); verified += 1
                }
                call.resolve(["verifiedCount": verified])
            } catch { call.reject("Unable to restore confirmed membership. Please try again later.") }
        }
    }
}

@objc(RavnBillingViewController)
class RavnBillingViewController: CAPBridgeViewController {
    override open func capacitorDidLoad() {
        bridge?.registerPluginInstance(RavnStoreBillingPlugin())
        bridge?.registerPluginInstance(RavnNotificationsPlugin())
    }
}
