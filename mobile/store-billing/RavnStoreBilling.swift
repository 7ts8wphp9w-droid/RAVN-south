import StoreKit
import Capacitor

// Build 12 integration preview. Do not enable purchase until provider verification,
// renewal/refund notifications, account binding and entitlement tests pass.
@objc(RavnStoreBillingPlugin)
public class RavnStoreBillingPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "RavnStoreBillingPlugin"
    public let jsName = "RavnStoreBilling"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "catalogue", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "purchase", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "existingTransactions", returnType: CAPPluginReturnPromise)
    ]
    private let purchasesEnabled = false
    private let ids = Set(["com.ravnsouth.jack.monthly", "com.ravnsouth.jill.monthly", "com.ravnsouth.both.monthly", "com.ravnsouth.programmes.monthly", "com.ravnsouth.premium.monthly"])

    @objc func catalogue(_ call: CAPPluginCall) {
        Task { @MainActor in
            do {
                let products = try await Product.products(for: ids)
                let data: [[String: Any]] = products.filter { $0.type == .autoRenewable }.map {
                    ["id": $0.id, "name": $0.displayName, "localizedPrice": $0.displayPrice]
                }
                call.resolve(["products": data, "purchasesEnabled": purchasesEnabled])
            } catch { call.reject("Store catalogue unavailable") }
        }
    }

    @objc func purchase(_ call: CAPPluginCall) {
        guard purchasesEnabled else { call.reject("Server verification is not enabled"); return }
        guard let id = call.getString("productId"), ids.contains(id),
              let account = call.getString("accountId"), let uuid = UUID(uuidString: account) else {
            call.reject("Invalid product or account"); return
        }
        Task { @MainActor in
            do {
                guard let product = try await Product.products(for: [id]).first, product.type == .autoRenewable else {
                    call.reject("Subscription unavailable"); return
                }
                switch try await product.purchase(options: [.appAccountToken(uuid)]) {
                case .success(let result):
                    guard case .verified(let transaction) = result else { call.reject("Purchase requires verification"); return }
                    // No finish or entitlement grant: the server must verify the JWS and bind the account first.
                    call.resolve(["status": "serverVerificationRequired", "productId": transaction.productID, "transactionJWS": result.jwsRepresentation])
                case .pending: call.resolve(["status": "pending"])
                case .userCancelled: call.resolve(["status": "cancelled"])
                @unknown default: call.reject("Unrecognized purchase result")
                }
            } catch { call.reject("Unable to complete store purchase") }
        }
    }

    @objc func existingTransactions(_ call: CAPPluginCall) {
        Task { @MainActor in
            var evidence = [[String: Any]]()
            for await result in StoreKit.Transaction.currentEntitlements {
                guard case .verified(let transaction) = result, ids.contains(transaction.productID) else { continue }
                evidence.append(["productId": transaction.productID, "transactionJWS": result.jwsRepresentation])
            }
            call.resolve(["transactions": evidence])
        }
    }
}

@objc(RavnBillingViewController)
class RavnBillingViewController: CAPBridgeViewController {
    override open func capacitorDidLoad() {
        bridge?.registerPluginInstance(RavnStoreBillingPlugin())
    }
}
