Pod::Spec.new do |s|
  s.name           = 'MkActivityReport'
  s.version        = '1.0.0'
  s.summary        = 'Hosts the Screen Time per-app report view (DeviceActivityReport)'
  s.author         = 'Mkhayakh'
  s.homepage       = 'https://github.com/ouerf-man'
  s.license        = { :type => 'MIT' }
  s.platforms      = { :ios => '16.4' }
  s.source         = { git: '' }
  s.static_framework = true
  s.dependency 'ExpoModulesCore'
  s.frameworks     = 'DeviceActivity', 'FamilyControls', 'SwiftUI', 'ActivityKit', 'BackgroundTasks', 'WidgetKit'
  s.source_files   = '**/*.swift'
  s.pod_target_xcconfig = { 'DEFINES_MODULE' => 'YES', 'SWIFT_COMPILATION_MODE' => 'wholemodule' }
end
