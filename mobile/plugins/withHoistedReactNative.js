const { withProjectBuildGradle } = require("@expo/config-plugins");

// The picker Gradle project looks only in mobile/node_modules. Resolve the
// React Native package from the workspace so clean Expo prebuilds also work.
module.exports = function withHoistedReactNative(config) {
  return withProjectBuildGradle(config, (config) => {
    const declaration =
      `ext.REACT_NATIVE_NODE_MODULES_DIR = new File(["node", "--print", ` +
      `"require.resolve('react-native/package.json')"].execute(null, rootDir).text.trim()).getParentFile().getAbsolutePath()`;
    if (!config.modResults.contents.includes("ext.REACT_NATIVE_NODE_MODULES_DIR")) {
      if (!config.modResults.contents.includes('apply plugin: "expo-root-project"')) {
        throw new Error("Cannot locate the Expo root Gradle plugin declaration");
      }
      config.modResults.contents = config.modResults.contents.replace(
        'apply plugin: "expo-root-project"',
        `${declaration}\n\napply plugin: "expo-root-project"`,
      );
    }
    return config;
  });
};
