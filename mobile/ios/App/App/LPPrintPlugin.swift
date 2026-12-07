import Capacitor
import UIKit
import WebKit

/// Opens the system print sheet for the clinician summary, so it can go to an
/// AirPrint printer or be saved as a PDF from the sheet's share button.
///
/// A web view ignores `window.print()`, so the native glue (mobile/src/native.js)
/// routes the web app's print call here with the summary as a standalone HTML
/// document. A markup formatter lays that document out at paper size, which
/// printing the live web view would not: it would print the phone-width screen.
@objc(LPPrintPlugin)
public class LPPrintPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "LPPrintPlugin"
    public let jsName = "LPPrint"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "printPage", returnType: CAPPluginReturnPromise)
    ]

    @objc func printPage(_ call: CAPPluginCall) {
        let jobName = call.getString("jobName") ?? "Lunar Pad"
        guard let html = call.getString("html"), !html.isEmpty else {
            call.reject("Nothing to print")
            return
        }

        DispatchQueue.main.async { [weak self] in
            guard let webView = self?.webView else {
                call.reject("No web view to print")
                return
            }

            let info = UIPrintInfo(dictionary: nil)
            info.outputType = .general
            info.jobName = jobName
            info.orientation = .portrait

            let controller = UIPrintInteractionController.shared
            controller.printInfo = info
            controller.showsNumberOfCopies = true
            let formatter = UIMarkupTextPrintFormatter(markupText: html)
            // Half-inch margins on every side.
            formatter.perPageContentInsets = UIEdgeInsets(top: 36, left: 36, bottom: 36, right: 36)
            controller.printFormatter = formatter

            let done: UIPrintInteractionController.CompletionHandler = { _, completed, error in
                if let error = error {
                    call.reject("Printing failed: \(error.localizedDescription)")
                } else {
                    call.resolve(["completed": completed])
                }
            }

            // On iPad the print options appear as a popover, which needs an
            // anchor; the middle of the web view is as good as any.
            if UIDevice.current.userInterfaceIdiom == .pad {
                let bounds = webView.bounds
                let anchor = CGRect(x: bounds.midX, y: bounds.midY, width: 1, height: 1)
                controller.present(from: anchor, in: webView, animated: true, completionHandler: done)
            } else {
                controller.present(animated: true, completionHandler: done)
            }
        }
    }
}
