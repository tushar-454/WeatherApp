const { getDefaultConfig } = require("expo/metro-config");
const { withNativewind } = require("nativewind/metro");
const path = require("node:path");

const config = getDefaultConfig(__dirname);
const resolveRequest = config.resolver.resolveRequest;
const nativewindConfig = withNativewind(config);
const nativewindResolveRequest = nativewindConfig.resolver.resolveRequest;
const assetPackageRoot = path.dirname(require.resolve("expo-asset/package.json")) + path.sep;

nativewindConfig.resolver.resolveRequest = (context, moduleName, platform) => {
  // react-native-css 3.1.0-rc.1 omits AssetRegistry from its React Native shim.
  // Let Expo's asset loader use the real registry until upstream #506 is fixed.
  if (moduleName === "react-native" && context.originModulePath.startsWith(assetPackageRoot)) {
    return (resolveRequest ?? context.resolveRequest)(context, moduleName, platform);
  }

  return nativewindResolveRequest(context, moduleName, platform);
};

module.exports = nativewindConfig;
