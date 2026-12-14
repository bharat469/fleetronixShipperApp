const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');
const os = require('os');

function patchFile(filePath) {
  if (fs.existsSync(filePath)) {
    try {
      let content = fs.readFileSync(filePath, 'utf8');
      if (content.includes('std::format')) {
        content = content.replace(
          /return std::format\("{}%", dimension\.value\);/g,
          'return std::to_string(dimension.value) + "%";'
        );
        content = content.replace(
          /std::string\(std::format\("{}%", dimension\.value\)\)/g,
          'std::to_string(dimension.value) + "%"'
        );
        content = content.replace(
          /std::format\("{}%", dimension\.value\)/g,
          'std::to_string(dimension.value) + "%"'
        );
        fs.writeFileSync(filePath, content, 'utf8');
        console.log('[patch-format] Patched:', filePath);
      }
    } catch (e) {
      console.error('[patch-format] Error patching:', filePath, e.message);
    }
  }
}

// 1. Patch node_modules
const targetFile = path.join(
  __dirname,
  '../node_modules/react-native/ReactCommon/react/renderer/core/graphicsConversions.h'
);
patchFile(targetFile);

// 2. Patch gradle cache transforms
try {
  const gradleCachesDir = path.join(os.homedir(), '.gradle/caches');
  if (fs.existsSync(gradleCachesDir)) {
    const files = execSync(
      `find "${gradleCachesDir}" -name "graphicsConversions.h" 2>/dev/null`,
      { encoding: 'utf8' }
    )
      .split('\n')
      .map((f) => f.trim())
      .filter(Boolean);

    for (const file of files) {
      patchFile(file);
    }
  }
} catch (e) {
  console.warn('[patch-format] Warning while searching gradle cache:', e.message);
}
