//
//  ShieldConfigurationExtension.swift
//  ShieldConfiguration
//
//  Created by Robert Herber on 2024-10-25.
//

import Foundation
import ManagedSettings
import ManagedSettingsUI
import UIKit
import os

func convertBase64StringToImage(imageBase64String: String?) -> UIImage? {
  if let imageBase64String = imageBase64String {
    let imageData = Data(base64Encoded: imageBase64String)
    let image = UIImage(data: imageData!)
    return image
  }

  return nil
}

func buildLabel(text: String?, with color: UIColor?, placeholders: [String: String?])
  -> ShieldConfiguration.Label? {
  if let text = text {
    let color = color ?? UIColor.label
    return .init(text: replacePlaceholders(text, with: placeholders), color: color)
  }

  return nil
}

// App Group configurations can outlive the app version that wrote them.
private func isolateSignedHP(_ text: String?) -> String? {
  text?.replacingOccurrences(
    of: "(?<!\\x{2066})[+−-][0-9]+(?:\\s*/\\s*[0-9]+)?\\s+HP\\b",
    with: "\u{2066}$0\u{2069}",
    options: .regularExpression
  )
}

func loadImageFromAppGroupDirectory(relativeFilePath: String) -> UIImage? {
  guard let appGroupDirectory = getAppGroupDirectory() else { return nil }

  let fileURL = appGroupDirectory.appendingPathComponent(relativeFilePath)

  // Load the image data
  guard let imageData = try? Data(contentsOf: fileURL) else {
    print("Error: Could not load data from \(fileURL.path)")
    return nil
  }

  // Create and return the UIImage
  return UIImage(data: imageData)
}

func resolveIcon(dict: [String: Any]) -> UIImage? {
  let iconAppGroupRelativePath = dict["iconAppGroupRelativePath"] as? String
  let iconSystemName = dict["iconSystemName"] as? String

  var image: UIImage?

  if let iconSystemName = iconSystemName {
    image = UIImage(systemName: iconSystemName)
  }

  if let iconAppGroupRelativePath = iconAppGroupRelativePath {
    image = loadImageFromAppGroupDirectory(relativeFilePath: iconAppGroupRelativePath)
  }

  if let iconTint = getColor(color: dict["iconTint"] as? [String: Double]) {
    image = image?.withTintColor(iconTint, renderingMode: .alwaysOriginal)
  }

  return image
}

func buildShield(placeholders: [String: String?], config: [String: Any]?)
  -> ShieldConfiguration {

  if let appGroup = appGroup {
    logger.log("Calling getShieldConfiguration with appgroup: \(appGroup, privacy: .public)")
  } else {
    logger.log("Calling getShieldConfiguration without appgroup!")
  }

  CFPreferencesAppSynchronize(kCFPreferencesCurrentApplication)

  if let config = config {
    let backgroundColor = getColor(color: config["backgroundColor"] as? [String: Double])

    let title = config["title"] as? String
    let titleColor = getColor(color: config["titleColor"] as? [String: Double])

    let subtitle = config["subtitle"] as? String
    let subtitleColor = getColor(color: config["subtitleColor"] as? [String: Double])

    let primaryButtonLabel = config["primaryButtonLabel"] as? String
    let primaryButtonLabelColor = getColor(
      color: config["primaryButtonLabelColor"] as? [String: Double])
    let primaryButtonBackgroundColor = getColor(
      color: config["primaryButtonBackgroundColor"] as? [String: Double])

    let secondaryButtonLabel = config["secondaryButtonLabel"] as? String
    let secondaryButtonLabelColor = getColor(
      color: config["secondaryButtonLabelColor"] as? [String: Double]
    )

    let shield = ShieldConfiguration(
      backgroundBlurStyle: config["backgroundBlurStyle"] != nil
        ? (config["backgroundBlurStyle"] as? Int).flatMap(UIBlurEffect.Style.init) : nil,
      backgroundColor: backgroundColor,
      icon: resolveIcon(dict: config),
      title: buildLabel(text: title, with: titleColor, placeholders: placeholders),
      subtitle: buildLabel(text: subtitle, with: subtitleColor, placeholders: placeholders),
      primaryButtonLabel: buildLabel(
        text: isolateSignedHP(primaryButtonLabel), with: primaryButtonLabelColor, placeholders: placeholders),
      primaryButtonBackgroundColor: primaryButtonBackgroundColor,
      secondaryButtonLabel: buildLabel(
        text: isolateSignedHP(secondaryButtonLabel), with: secondaryButtonLabelColor, placeholders: placeholders)
    )
    logger.log("shield initialized")

    return shield
  }

  return ShieldConfiguration()
}

/// Mkhayakh has one selection ("tracked") and every block writes its shield to the fallback key
/// (updateShield in Shared.swift). The library's per-selection lookup asked DeviceActivityCenter
/// and decoded every saved selection on each draw. On the owner's iPhone (2026-11-21) iOS sometimes
/// drew its own grey "Restricted" screen first and ours after a tap: most likely that work ran past
/// iOS's time limit on a cold start.
/// So the shield reads the saved design directly and never calls Screen Time while drawing.
private func savedShieldConfig() -> [String: Any]? {
  CFPreferencesAppSynchronize(kCFPreferencesCurrentApplication)
  if let config = userDefaults?.dictionary(forKey: FALLBACK_SHIELD_CONFIGURATION_KEY) { return config }
  if let config = userDefaults?.dictionary(forKey: SHIELD_CONFIGURATION_FOR_SELECTION_PREFIX + "_tracked") {
    return config
  }
  logger.error("mkShield: no saved shield design, iOS shows its default")
  return nil
}

private func mkShield(name: String?, kind: String) -> ShieldConfiguration {
  let started = Date()
  let shield = buildShield(placeholders: ["applicationOrDomainDisplayName": name], config: savedShieldConfig())
  let ms = Int(Date().timeIntervalSince(started) * 1000)
  logger.notice("mkShield: drew \(kind, privacy: .public) shield in \(ms, privacy: .public) ms")
  return shield
}

// Override the functions below to customize the shields used in various situations.
// The system provides a default appearance for any methods that your subclass doesn't override.
// Make sure that your class name matches the NSExtensionPrincipalClass in your Info.plist.
class ShieldConfigurationExtension: ShieldConfigurationDataSource {
  override func configuration(shielding application: Application) -> ShieldConfiguration {
    mkShield(name: application.localizedDisplayName, kind: "application")
  }

  override func configuration(shielding application: Application, in category: ActivityCategory)
    -> ShieldConfiguration {
    mkShield(name: application.localizedDisplayName, kind: "application_category")
  }

  override func configuration(shielding webDomain: WebDomain) -> ShieldConfiguration {
    mkShield(name: webDomain.domain, kind: "web_domain")
  }

  override func configuration(shielding webDomain: WebDomain, in category: ActivityCategory)
    -> ShieldConfiguration {
    mkShield(name: webDomain.domain, kind: "web_domain_category")
  }
}
